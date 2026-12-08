import { useState, useCallback, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { markInternalBrowser } from "@/lib/internalTraffic";

const TOKEN_STORAGE_KEY = "admin_token";
const TOKEN_EXPIRY_KEY = "admin_token_expiry";

interface AdminAuthState {
  isAuthenticated: boolean;
  isLoading: boolean;
  token: string | null;
  login: (password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
}

const safeSessionStorage = {
  getItem(key: string): string | null {
    if (typeof window === "undefined") return null;
    try {
      return window.sessionStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem(key: string, value: string) {
    if (typeof window === "undefined") return;
    try {
      window.sessionStorage.setItem(key, value);
    } catch {
      // Ignore storage errors (e.g. blocked in iframe/private mode)
    }
  },
  removeItem(key: string) {
    if (typeof window === "undefined") return;
    try {
      window.sessionStorage.removeItem(key);
    } catch {
      // Ignore storage errors
    }
  },
};

const getStoredAuth = () => {
  const storedToken = safeSessionStorage.getItem(TOKEN_STORAGE_KEY);
  const storedExpiry = safeSessionStorage.getItem(TOKEN_EXPIRY_KEY);

  if (!storedToken || !storedExpiry) {
    return { token: null, isAuthenticated: false };
  }

  const expiryTime = parseInt(storedExpiry, 10);
  if (!Number.isFinite(expiryTime) || Date.now() >= expiryTime) {
    safeSessionStorage.removeItem(TOKEN_STORAGE_KEY);
    safeSessionStorage.removeItem(TOKEN_EXPIRY_KEY);
    return { token: null, isAuthenticated: false };
  }

  return { token: storedToken, isAuthenticated: true };
};

export function useAdminAuth(): AdminAuthState {
  const initialAuth = getStoredAuth();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(!!initialAuth.token);
  const [token, setToken] = useState<string | null>(initialAuth.token);

  useEffect(() => {
    if (!token) { setIsLoading(false); return; }
    let active = true;
    setIsLoading(true);
    void supabase.functions.invoke("manage-partners", {
      body: { action: "check-admin-session", token },
    }).then(({ data, error }) => {
      if (!active) return;
      if (!error && data?.success === true) {
        setIsAuthenticated(true);
        void markInternalBrowser(token);
      } else {
        safeSessionStorage.removeItem(TOKEN_STORAGE_KEY);
        safeSessionStorage.removeItem(TOKEN_EXPIRY_KEY);
        setToken(null);
        setIsAuthenticated(false);
      }
      setIsLoading(false);
    }).catch(() => {
      if (!active) return;
      setIsAuthenticated(false);
      setIsLoading(false);
    });
    return () => { active = false; };
  }, [token]);

  const login = useCallback(async (password: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const { data, error } = await supabase.functions.invoke("admin-login", {
        body: { password },
      });

      if (error) {
        // Non-2xx (t.ex. 401 fel lösenord, 429 rate limit): läs serverns meddelande
        const ctx = (error as { context?: Response }).context;
        if (ctx && typeof ctx.json === "function") {
          try {
            const body = await ctx.json();
            if (body?.error) return { success: false, error: String(body.error) };
          } catch {
            // ignorera tolkningsfel
          }
        }
        return { success: false, error: "Kunde inte ansluta till servern" };
      }

      if (data?.error) {
        return { success: false, error: data.error };
      }

      if (data.success && data.token) {
        const expiryTime = Date.now() + data.expiresIn;
        safeSessionStorage.setItem(TOKEN_STORAGE_KEY, data.token);
        safeSessionStorage.setItem(TOKEN_EXPIRY_KEY, expiryTime.toString());

        setToken(data.token);
        setIsAuthenticated(true);
        void markInternalBrowser(data.token);
        return { success: true };
      }

      return { success: false, error: "Oväntat svar från servern" };
    } catch (err) {
      console.error("Login exception:", err);
      return { success: false, error: "Ett fel uppstod vid inloggning" };
    }
  }, []);

  const logout = useCallback(() => {
    safeSessionStorage.removeItem(TOKEN_STORAGE_KEY);
    safeSessionStorage.removeItem(TOKEN_EXPIRY_KEY);
    setToken(null);
    setIsAuthenticated(false);
  }, []);

  return {
    isAuthenticated,
    isLoading,
    token,
    login,
    logout,
  };
}


