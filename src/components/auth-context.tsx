"use client";

import { apiRequest, ApiClientError } from "@/lib/api-client";
import type { AuthUser, Role } from "@/lib/api-types";
import {
  clearAuthStorage,
  loadAuthFromStorage,
  saveAuthToStorage,
} from "@/lib/auth-storage";
import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

type RegisterInput = {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phoneNumber?: string;
  role?: Extract<Role, "PATIENT" | "DOCTOR">;
  specialtyId?: string;
};

type AuthContextValue = {
  loading: boolean;
  token: string | null;
  user: AuthUser | null;
  isAuthed: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (input: RegisterInput) => Promise<AuthUser>;
  logout: () => void;
  refreshMe: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);

  const logout = useCallback(() => {
    clearAuthStorage();
    setToken(null);
    setUser(null);
    if (pathname !== "/") router.push("/");
  }, [pathname, router]);

  const refreshMe = useCallback(async () => {
    if (!token) return;
    try {
      const res = await apiRequest<AuthUser>("/users/me", {
        method: "GET",
        token,
      });
      setUser(res.data);
      saveAuthToStorage({ token, user: res.data });
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) logout();
      throw err;
    }
  }, [logout, token]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await apiRequest<{ user: AuthUser; accessToken: string }>(
      "/auth/login",
      {
        method: "POST",
        body: JSON.stringify({ email, password }),
      },
    );
    setToken(res.data.accessToken);
    setUser(res.data.user);
    saveAuthToStorage({ token: res.data.accessToken, user: res.data.user });
    return res.data.user;
  }, []);

  const register = useCallback(
    async (input: RegisterInput) => {
      await apiRequest("/auth/register", {
        method: "POST",
        body: JSON.stringify(input),
      });
      return await login(input.email, input.password);
    },
    [login],
  );

  useEffect(() => {
    const stored = loadAuthFromStorage();
    setToken(stored.token);
    setUser(stored.user);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!token) return;
    refreshMe().catch(() => {});
  }, [refreshMe, token]);

  const value = useMemo<AuthContextValue>(
    () => ({
      loading,
      token,
      user,
      isAuthed: Boolean(token && user),
      login,
      register,
      logout,
      refreshMe,
    }),
    [loading, token, user, login, register, logout, refreshMe],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}
