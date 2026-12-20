import { useState, useEffect, useCallback } from "react";
import { authApi } from "@/services/auth.api";
import { apiClient } from "@/services/api-client";
import type { Business, User } from "@/types";

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);

  const checkSession = useCallback(async () => {
    try {
      if (!apiClient.getToken()) {
        setLoading(false);
        return;
      }

      const session = await authApi.getSession();
      setUser(session.user);
      setBusinesses(session.businesses ?? []);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  const signIn = async (email: string, password: string, remember = true) => {
    const result = await authApi.login(email, password, remember);
    setUser(result.user);
    return result;
  };

  const signUp = async (
    email: string,
    password: string,
    metadata?: { business_name: string; username: string },
  ) => {
    const result = await authApi.signup(
      email,
      password,
      metadata?.business_name || "",
      metadata?.username || email.split("@")[0],
    );
    if (result.token) setUser(result.user);
    return result;
  };

  const signOut = async () => {
    await authApi.logout();
    setUser(null);
  };

  return {
    user,
    businesses,
    loading,
    signIn,
    signUp,
    signOut,
  };
}
