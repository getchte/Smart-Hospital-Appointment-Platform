import type { AuthUser } from "./api-types";

const TOKEN_KEY = "appointments_access_token";
const USER_KEY = "appointments_user";

export function loadAuthFromStorage(): { token: string | null; user: AuthUser | null } {
  if (typeof window === "undefined") return { token: null, user: null };

  const token = window.localStorage.getItem(TOKEN_KEY);
  const userRaw = window.localStorage.getItem(USER_KEY);

  if (!userRaw) return { token, user: null };
  try {
    const user = JSON.parse(userRaw) as AuthUser;
    return { token, user };
  } catch {
    return { token, user: null };
  }
}

export function saveAuthToStorage(params: { token: string; user: AuthUser }) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(TOKEN_KEY, params.token);
  window.localStorage.setItem(USER_KEY, JSON.stringify(params.user));
}

export function clearAuthStorage() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(USER_KEY);
}

