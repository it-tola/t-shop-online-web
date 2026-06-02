import type { User } from "./user";

export interface AuthResponse
{
  /** Short-lived JWT access token — kept in memory only */
  accessToken: string;
  /** Long-lived refresh token — stored in httpOnly cookie by server */
  refreshToken?: string;
  user: User;
}

export interface RefreshResponse
{
  accessToken: string;
}