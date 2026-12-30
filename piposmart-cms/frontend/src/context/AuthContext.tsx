import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, type ReactNode } from "react";

import { CmsApiError, cmsApi } from "@/lib/api";
import type { AdminUser } from "@/lib/permissions";

export const AUTH_QUERY_KEY = ["auth", "me"] as const;

type AuthContextValue = {
  user: AdminUser | null;
  loading: boolean;
  setUser: (user: AdminUser | null) => void;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery<AdminUser | null>({
    queryKey: AUTH_QUERY_KEY,
    queryFn: async () => {
      try {
        return await cmsApi.me();
      } catch (err) {
        if (err instanceof CmsApiError && err.status === 401) {
          return null;
        }
        throw err;
      }
    },
    retry: false,
    staleTime: 60_000,
  });

  const value: AuthContextValue = {
    user: data ?? null,
    loading: isLoading,
    setUser: (next) => {
      queryClient.setQueryData(AUTH_QUERY_KEY, next);
    },
    refresh: async () => {
      await queryClient.invalidateQueries({ queryKey: AUTH_QUERY_KEY });
    },
    logout: async () => {
      try {
        await cmsApi.logout();
      } finally {
        queryClient.clear();
        queryClient.setQueryData(AUTH_QUERY_KEY, null);
      }
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
