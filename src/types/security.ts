export interface Environment {
  readonly apiBaseUrl: string;
  readonly wsUrl: string;
  isProd: boolean;
  googleClientIdWeb: string;
  googleClientIdAndroid: string;
}

export interface ApiOptions extends RequestInit {
  skipAuth?: boolean;
  _csrfRetried?: boolean;
  _tokenRefreshed?: boolean;
  encrypt?: boolean;
  turnstileToken?: string;
}

export interface EncryptedPayload {
  key: string;
  iv: string;
  data: string;
}

export interface HybridEncryptionResult {
  payload: EncryptedPayload;
  aesKey: CryptoKey;
}
