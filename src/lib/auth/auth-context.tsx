"use client";

import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type {
  UserProfile,
  LoginRequest,
  RegisterRequest,
} from "../api/types";
import * as authApi from "../api/auth";
import { setTokens, clearTokens, getAccessToken } from "./token-storage";

const USER_STORAGE_KEY = "dte_user_profile";

function getStoredUser(): UserProfile | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setStoredUser(user: UserProfile | null): void {
  if (typeof window === "undefined") return;
  try {
    if (user) {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_STORAGE_KEY);
    }
  } catch {
    // ignorar error de cuota o modo privado
  }
}

function httpStatus(err: unknown): number | undefined {
  if (err && typeof err === "object" && "status" in err) {
    const status = (err as { status?: number }).status;
    return typeof status === "number" ? status : undefined;
  }
  return undefined;
}

type AuthState =
  | { status: "loading" }
  | { status: "unauthenticated" }
  | { status: "authenticated"; user: UserProfile };

type AuthContextValue = AuthState & {
  login: (data: LoginRequest) => Promise<"online" | "offline">;
  register: (data: RegisterRequest) => Promise<"online" | "offline">;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<AuthState>(() => {
    const token = getAccessToken();
    if (!token) return { status: "unauthenticated" };
    if (token === "demo_token_bypass") {
      const cached = getStoredUser();
      if (cached) return { status: "authenticated", user: cached };
      clearTokens();
      return { status: "unauthenticated" };
    }
    return { status: "loading" };
  });

  useEffect(() => {
    const token = getAccessToken();
    if (!token || token === "demo_token_bypass") {
      return;
    }

    let cancelled = false;
    authApi
      .fetchMe()
      .then((user) => {
        if (cancelled) return;
        setStoredUser(user);
        setState({ status: "authenticated", user });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const cached = getStoredUser();
        // Si el API no responde, conservar la sesión para seguir emitiendo en local.
        if (cached && (!navigator.onLine || httpStatus(err) === undefined)) {
          setState({ status: "authenticated", user: cached });
          return;
        }
        clearTokens();
        setStoredUser(null);
        setState({ status: "unauthenticated" });
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(
    async (data: LoginRequest): Promise<"online" | "offline"> => {
      try {
        const res = await authApi.login(data);
        setTokens(res.accessToken, res.refreshToken);
        setStoredUser(res.user);
        setState({ status: "authenticated", user: res.user });
        queryClient.clear();
        return "online";
      } catch (err: unknown) {
        if (httpStatus(err) !== undefined) throw err;
        const fallbackUser: UserProfile = {
          id: "usr-local",
          email: data.email,
          name: data.email.split("@")[0] || "Cajero",
          role: "admin",
          organizationId: "org-local",
        };
        setTokens("demo_token_bypass", "demo_refresh_bypass");
        setStoredUser(fallbackUser);
        setState({ status: "authenticated", user: fallbackUser });
        queryClient.clear();
        toast.message("Sin conexión con el servidor. Sesión local temporal.");
        return "offline";
      }
    },
    [queryClient],
  );

  const register = useCallback(
    async (data: RegisterRequest): Promise<"online" | "offline"> => {
      try {
        const res = await authApi.register(data);
        setTokens(res.accessToken, res.refreshToken);
        setStoredUser(res.user);
        setState({ status: "authenticated", user: res.user });
        queryClient.clear();
        return "online";
      } catch (err: unknown) {
        if (httpStatus(err) !== undefined) throw err;
        const fallbackUser: UserProfile = {
          id: "usr-local",
          email: data.email,
          name: data.name,
          role: "admin",
          organizationId: "org-local",
        };
        setTokens("demo_token_bypass", "demo_refresh_bypass");
        setStoredUser(fallbackUser);
        setState({ status: "authenticated", user: fallbackUser });
        queryClient.clear();
        toast.message("Sin conexión con el servidor. Cuenta local temporal.");
        return "offline";
      }
    },
    [queryClient],
  );

  const logout = useCallback(() => {
    clearTokens();
    setStoredUser(null);
    setState({ status: "unauthenticated" });
    queryClient.clear();
  }, [queryClient]);

  return (
    <AuthContext.Provider value={{ ...state, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
