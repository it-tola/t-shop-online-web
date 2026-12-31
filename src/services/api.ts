import { useAuthStore } from "../stores/auth.store";
import { env } from "../environments/environment";
import router from "../router/app.route";
import { extractCsrfTokenFromCookie } from "../utils/security";
import {
  encryptHybridPayload,
  decryptHybridResponse,
} from "../utils/decryptData";

let cachedCsrf: { token: string; headerName: string } | null = null;
let csrfPromise: Promise<string | null> | null = null;
let refreshPromise: Promise<boolean> | null = null;

/**
 * Fetches fresh CSRF token from GET /auth/csrf.
 * Used automatically on mutating requests when document.cookie does not contain XSRF-TOKEN.
 */
export async function fetchServerCsrf(force = false): Promise<string | null> {
  if (force) cachedCsrf = null;
  if (cachedCsrf?.token) return cachedCsrf.token;
  if (csrfPromise) return csrfPromise;
  csrfPromise = (async () => {
    try {
      const auth = useAuthStore();
      const headers: Record<string, string> = {
        Accept: "application/json",
        "X-Requested-With": "XMLHttpRequest",
      };
      if (auth.accessToken)
        headers.Authorization = `Bearer ${auth.accessToken}`;
      const res = await fetch(env.apiBaseUrl + "/auth/csrf", {
        credentials: "include",
        headers,
      });
      if (res.ok) {
        const data = await res.json();
        const payload = data?.data || data;
        const token =
          payload?.token ||
          payload?.csrfToken ||
          (typeof data === "string" ? data : null);
        if (token)
          cachedCsrf = {
            token,
            headerName: payload?.headerName || "X-XSRF-TOKEN",
          };
        return token;
      }
    } catch {}
    return null;
  })();
  try {
    return await csrfPromise;
  } finally {
    csrfPromise = null;
  }
}

export function getCsrfHeaderName(): string {
  return cachedCsrf?.headerName || "X-XSRF-TOKEN";
}

/**
 * Extracts CSRF token from browser cookies (Spring Security standard XSRF-TOKEN)
 * or from DOM meta tags for anti-CSRF protection on mutating requests.
 */
export function getCsrfToken(): string | null {
  if (typeof document === "undefined") return null;

  // 1. Read standard Spring Security cookie 'XSRF-TOKEN' or 'CSRF-TOKEN'
  const tokenFromCookie = extractCsrfTokenFromCookie(document.cookie);
  if (tokenFromCookie) {
    return tokenFromCookie;
  }

  // 2. Fallback to cached token retrieved via GET /auth/csrf
  if (cachedCsrf?.token) {
    return cachedCsrf.token;
  }

  // 3. Fallback to HTML meta tags if provided by server-rendered template
  const metaTag = document.querySelector(
    'meta[name="_csrf"], meta[name="csrf-token"]',
  ) as HTMLMetaElement | null;
  if (metaTag && metaTag.content) {
    return metaTag.content;
  }

  return null;
}

import type { ApiOptions } from "../types/security";

export class ApiError extends Error {
  public readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function extractErrorText(value: unknown): string | null {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed && trimmed !== "[object Object]" ? trimmed : null;
  }
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    return extractErrorText(record.message) || extractErrorText(record.error);
  }
  return null;
}

function resolveErrorMessage(
  errorData: any,
  status: number,
  fallback: string,
): string {
  if (status === 408 || status === 502 || status === 503 || status === 504) {
    return "Connection timed out. Please try again in a moment.";
  }
  return (
    extractErrorText(errorData?.message) ||
    extractErrorText(errorData?.error) ||
    extractErrorText(errorData) ||
    fallback
  );
}

/**
 * Hardened Fetch API wrapper designed for Spring Boot BFF session & hybrid encryption authentication.
 *
 * Key architecture principles:
 * - Hybrid encryption support (Section 0): Encrypts body with ephemeral AES-GCM + RSA-OAEP when options.encrypt = true.
 * - Automatic response decryption: Detects { isEncrypted: true, iv, data } and decrypts in Web Crypto.
 * - Credentials included on all requests ('credentials: include') to send HttpOnly session cookies.
 * - Anti-CSRF defense: Automatically attaches 'X-XSRF-TOKEN' on mutating methods and 'X-Requested-With'.
 * - Clean 401 & 403 handling without infinite redirect loops.
 */
export async function api<T>(
  url: string,
  options: ApiOptions = {},
): Promise<T> {
  const auth = useAuthStore();
  const isFormData = options.body instanceof FormData;
  const method = (options.method || "GET").toUpperCase();
  const mutatingMethods = ["POST", "PUT", "PATCH", "DELETE"];

  const headers: Record<string, string> = {
    Accept: "application/json, text/plain, */*",
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    "X-Requested-With": "XMLHttpRequest",
    ...(options.headers as Record<string, string>),
  };

  // For ROLE_USER: Attach in-memory access token (no localStorage storage for max security)
  const token = auth.accessToken;
  if (token && !headers["Authorization"]) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  // Extract Turnstile token (from options.turnstileToken or root body)
  let activeTurnstileToken = options.turnstileToken;
  let cleanBodyObj: any = null;

  if (options.body && typeof options.body === "string" && !isFormData) {
    try {
      cleanBodyObj = JSON.parse(options.body);
      if (cleanBodyObj && typeof cleanBodyObj === "object") {
        if (!activeTurnstileToken && cleanBodyObj.turnstileToken) {
          activeTurnstileToken = cleanBodyObj.turnstileToken;
        }
        // Remove turnstile tokens from plaintext body so they are NEVER encrypted into AES ciphertext
        delete cleanBodyObj.turnstileToken;
        delete cleanBodyObj["cf-turnstile-response"];
        delete cleanBodyObj.cfTurnstileResponse;
      }
    } catch {
      cleanBodyObj = null;
    }
  } else if (options.body && typeof options.body === "object" && !isFormData) {
    cleanBodyObj = { ...options.body };
    if (!activeTurnstileToken && cleanBodyObj.turnstileToken) {
      activeTurnstileToken = cleanBodyObj.turnstileToken;
    }
    delete cleanBodyObj.turnstileToken;
    delete cleanBodyObj["cf-turnstile-response"];
    delete cleanBodyObj.cfTurnstileResponse;
  }

  // Cloudflare Turnstile verification response header
  if (activeTurnstileToken) {
    headers["CF-Turnstile-Response"] = activeTurnstileToken;
    headers["cf-turnstile-response"] = activeTurnstileToken;
  }

  // Attach CSRF token on state-changing requests
  if (mutatingMethods.includes(method)) {
    let csrf = getCsrfToken();
    if (!csrf) {
      csrf = await fetchServerCsrf();
    }
    const csrfHeaderName = getCsrfHeaderName();
    if (csrf && !headers[csrfHeaderName]) {
      headers[csrfHeaderName] = csrf;
    }
  }

  // Section 0.A: End-to-End Hybrid Request Encryption
  let requestEphemeralAesKey: CryptoKey | null = null;
  let requestBody = options.body;

  if (options.encrypt && (cleanBodyObj || options.body) && !isFormData) {
    try {
      const plaintext = cleanBodyObj
        ? JSON.stringify(cleanBodyObj)
        : typeof options.body === "string"
          ? options.body
          : JSON.stringify(options.body);

      const { payload, aesKey } = await encryptHybridPayload(plaintext);
      requestEphemeralAesKey = aesKey;

      // Root body containing encrypted payload + unencrypted turnstileToken at root level
      const rootPayload: Record<string, any> = {
        key: payload.key,
        iv: payload.iv,
        data: payload.data,
      };
      if (activeTurnstileToken) {
        rootPayload.turnstileToken = activeTurnstileToken;
      }

      requestBody = JSON.stringify(rootPayload);
      headers["X-Encrypt-Response"] = "true";
    } catch (encErr) {
      console.warn(
        "[Crypto] Hybrid payload encryption failed, falling back to plaintext:",
        encErr,
      );
    }
  } else if (!options.encrypt && cleanBodyObj) {
    if (activeTurnstileToken) {
      cleanBodyObj.turnstileToken = activeTurnstileToken;
    }
    requestBody = JSON.stringify(cleanBodyObj);
  }

  const targetUrl = env.apiBaseUrl + url;

  try {
    const res = await fetch(targetUrl, {
      credentials: "include",
      ...options,
      body: requestBody,
      headers,
    });

    if (res.ok) {
      const text = await res.text();
      let parsed: any;
      try {
        parsed = JSON.parse(text);
      } catch {
        return text as unknown as T;
      }

      // Section 0.B: Automatic Hybrid Response Decryption
      if (parsed && typeof parsed === "object") {
        if (parsed.isEncrypted === true && parsed.data && parsed.iv) {
          try {
            return (await decryptHybridResponse<T>(
              parsed.data,
              parsed.iv,
              requestEphemeralAesKey,
            )) as T;
          } catch (decErr) {
            console.error("[Crypto] Failed to decrypt response:", decErr);
            throw decErr;
          }
        }
        if (
          parsed.data &&
          typeof parsed.data === "object" &&
          parsed.data.isEncrypted === true &&
          parsed.data.data &&
          parsed.data.iv
        ) {
          try {
            const decrypted = await decryptHybridResponse<any>(
              parsed.data.data,
              parsed.data.iv,
              requestEphemeralAesKey,
            );
            return {
              ...parsed,
              data: decrypted,
            } as T;
          } catch (decErr) {
            console.error(
              "[Crypto] Failed to decrypt nested response:",
              decErr,
            );
            throw decErr;
          }
        }
      }

      return parsed as T;
    }

    // Parse error response (with hybrid decryption if encrypted)
    let errorData: any = null;
    try {
      const errorText = await res.text();
      errorData = JSON.parse(errorText);
      if (errorData && typeof errorData === "object") {
        if (errorData.isEncrypted === true && errorData.data && errorData.iv) {
          errorData = await decryptHybridResponse(
            errorData.data,
            errorData.iv,
            requestEphemeralAesKey,
          );
        } else if (
          errorData.data &&
          typeof errorData.data === "object" &&
          errorData.data.isEncrypted === true &&
          errorData.data.data &&
          errorData.data.iv
        ) {
          errorData = await decryptHybridResponse(
            errorData.data.data,
            errorData.data.iv,
            requestEphemeralAesKey,
          );
        }
      }
    } catch {}

    // ─── 401 Unauthorized Handling ──────────────────────────────────────────
    if (res.status === 401) {
      const isAuthMe = url.includes("/auth/me");
      const isLoginEndpoint =
        url.includes("/auth/login") || url.includes("/auth/google");
      const isRefreshEndpoint = url.includes("/auth/refresh");

      // If /auth/me returns 401, session is unauthenticated (guest / expired)
      if (isAuthMe) {
        auth.clearUserState();
        throw new ApiError("Unauthenticated session.", 401);
      }

      // If login failed, surface invalid credentials message without redirecting
      if (isLoginEndpoint) {
        const errorMessage = resolveErrorMessage(
          errorData,
          res.status,
          "Invalid username or password.",
        );
        throw new Error(errorMessage);
      }

      // Attempt automatic in-memory JWT refresh for ROLE_USER
      if (auth.refreshToken && !options._tokenRefreshed && !isRefreshEndpoint) {
        try {
          if (!refreshPromise) {
            const refreshToken = auth.refreshToken;
            refreshPromise = (async () => {
              const refreshRes = await fetch(env.apiBaseUrl + "/auth/refresh", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({ refreshToken }),
              });
              if (!refreshRes.ok) return false;
              const refreshData = await refreshRes.json();
              const payload = refreshData?.data || refreshData;
              if (!payload?.accessToken) return false;
              auth.setTokens(
                payload.accessToken,
                payload.refreshToken || refreshToken,
              );
              return true;
            })();
          }
          const refreshed = await refreshPromise;
          if (refreshed) {
            return await api<T>(url, { ...options, _tokenRefreshed: true });
          }
        } catch (refreshErr) {
          console.warn(
            "[Auth] In-memory JWT refresh attempt failed:",
            refreshErr,
          );
        } finally {
          refreshPromise = null;
        }
      }

      // For any other protected endpoint, session has expired
      const hadRefreshToken = !!auth.refreshToken;
      const wasLoggedIn = auth.isAuthenticated;
      auth.clearUserState();

      // Redirect to login only if not already on guest auth pages to avoid redirect loops
      const currentRouteName = router.currentRoute.value.name;
      if (
        (wasLoggedIn || hadRefreshToken) &&
        currentRouteName !== "register" &&
        currentRouteName !== "otp"
      ) {
        router.push({
          name: "register",
          query: wasLoggedIn
            ? { redirect: router.currentRoute.value.fullPath }
            : undefined,
        });
      }

      throw new ApiError(
        wasLoggedIn || hadRefreshToken
          ? "Session expired. Please log in again."
          : "Sign in required.",
        401,
      );
    }

    // ─── 403 Forbidden Handling ────────────────────────────────────────────
    if (res.status === 403) {
      // If CSRF rejected on a mutating request, attempt a single refresh and retry
      if (mutatingMethods.includes(method) && !options._csrfRetried) {
        console.warn(
          `[Security] 403 Forbidden on ${method} ${url}. Retrying with refreshed CSRF token...`,
        );
        const refreshedToken = await fetchServerCsrf(true);
        if (refreshedToken) {
          const refreshedHeaderName = getCsrfHeaderName();
          return api<T>(url, {
            ...options,
            _csrfRetried: true,
            headers: {
              ...options.headers,
              [refreshedHeaderName]: refreshedToken,
            },
          });
        }
      }

      const isSupportChatRequest =
        /^\/chat\/(admin\/(queue|my-tickets|reply)|conversations\/[^/]+\/messages)(\?|$)/.test(
          url,
        );
      if (isSupportChatRequest && auth.user?.role === "ROLE_ADMIN") {
        await auth.fetchCurrentUser();
      }

      console.warn(
        `[Security] 403 Forbidden on ${url}. Access denied or CSRF rejected.`,
      );
      const errorMessage = resolveErrorMessage(
        errorData,
        403,
        "Access denied. You do not have permission for this resource.",
      );
      throw new ApiError(errorMessage, 403);
    }

    // ─── Other Errors (4xx, 5xx) ───────────────────────────────────────────
    const errorMessage = resolveErrorMessage(
      errorData,
      res.status,
      `API error ${res.status} on ${url}`,
    );
    throw new ApiError(errorMessage, res.status);
  } catch (err: any) {
    const isNetworkOrTimeout =
      err?.name === "AbortError" ||
      err?.name === "TimeoutError" ||
      (err instanceof TypeError &&
        /fetch|network|load failed/i.test(err.message || ""));
    if (isNetworkOrTimeout) {
      const timeoutErr = new ApiError(
        "Connection timed out. Please try again in a moment.",
        0,
      );
      console.error(`[API Error] ${method} ${targetUrl}:`, err);
      throw timeoutErr;
    }

    const isExpectedGuestAuth =
      err instanceof ApiError &&
      err.status === 401 &&
      (url.includes("/auth/me") || err.message === "Sign in required.");
    if (!isExpectedGuestAuth) {
      if (import.meta.env.PROD) {
        console.error(
          `[API Error] ${method} ${url}: ${err?.message || "Request failed"}`,
        );
      } else {
        console.error(`[API Error] ${method} ${targetUrl}:`, err);
      }
    }
    throw err;
  }
}
