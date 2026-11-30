import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { AuthResponse, Session, User, UserResponse } from "@supabase/supabase-js";
import { getSupabaseClient, isSupabaseConfigured, supabase } from "@/lib/supabase";

type AuthContextValue = {
  configured: boolean;
  loading: boolean;
  session: Session | null;
  user: User | null;
  userId: string | null;
  recoveryMode: boolean;
  recoveryError: string | null;
  signIn: (email: string, password: string) => Promise<AuthResponse>;
  signUp: (email: string, password: string, displayName: string) => Promise<AuthResponse>;
  requestPasswordReset: (email: string, redirectTo: string) => Promise<{ error: Error | null }>;
  updatePassword: (password: string) => Promise<UserResponse>;
  clearRecoveryState: () => void;
  updateDisplayName: (displayName: string) => Promise<UserResponse>;
  signOut: () => Promise<{ error: Error | null }>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [recoveryError, setRecoveryError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;
    const client = getSupabaseClient();

    const recoveryUrlError = new URLSearchParams(window.location.hash.replace(/^#/, "")).get("error_description")
      ?? new URLSearchParams(window.location.search).get("error_description");
    const recoveryUrl = window.location.pathname === "/reset-password"
      || new URLSearchParams(window.location.hash.replace(/^#/, "")).get("type") === "recovery";
    if (recoveryUrl && recoveryUrlError) {
      setRecoveryMode(true);
      setRecoveryError(recoveryUrlError);
    }

    void client.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;
      if (error) console.error("[Dayweave] Unable to restore the Supabase session.", error);
      setSession(data.session);
      if (recoveryUrl && !data.session && !recoveryUrlError) {
        setRecoveryMode(true);
        setRecoveryError("This password reset link is invalid, expired, or has already been used.");
      }
      setLoading(false);
    });

    const { data: listener } = client.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      if (event === "PASSWORD_RECOVERY") {
        setRecoveryMode(true);
        setRecoveryError(null);
      } else if (event === "SIGNED_OUT") {
        setRecoveryMode(false);
        setRecoveryError(null);
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const value = useMemo<AuthContextValue>(() => ({
    configured: isSupabaseConfigured,
    loading,
    session,
    user: session?.user ?? null,
    userId: session?.user.id ?? null,
    recoveryMode,
    recoveryError,
    signIn: (email, password) => getSupabaseClient().auth.signInWithPassword({ email, password }),
    signUp: (email, password, displayName) => getSupabaseClient().auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: window.location.origin,
        data: { display_name: displayName },
      },
    }),
    requestPasswordReset: async (email, redirectTo) => {
      const { error } = await getSupabaseClient().auth.resetPasswordForEmail(email, { redirectTo });
      return { error };
    },
    updatePassword: (password) => getSupabaseClient().auth.updateUser({ password }),
    clearRecoveryState: () => {
      setRecoveryMode(false);
      setRecoveryError(null);
    },
    updateDisplayName: async (displayName) => {
      const trimmedDisplayName = displayName.trim();
      if (!trimmedDisplayName) throw new Error("Display name is required.");
      const response = await getSupabaseClient().auth.updateUser({ data: { display_name: trimmedDisplayName } });
      if (!response.error && response.data.user) {
        setSession((current) => current ? { ...current, user: response.data.user! } : current);
      }
      return response;
    },
    signOut: async () => {
      const { error } = await getSupabaseClient().auth.signOut();
      return { error };
    },
  }), [loading, recoveryError, recoveryMode, session]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
