import { createContext, useContext, useEffect, useMemo, useState } from "react";
import api, { tokenStore } from "../api/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const hydrateUser = async () => {
    const access = tokenStore.getAccess();
    if (!access) {
      setLoading(false);
      return;
    }
    try {
      const response = await api.get("/profile/");
      setUser(response.data);
    } catch {
      tokenStore.clear();
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    hydrateUser();
  }, []);

  const login = async (username, password) => {
    const tokenResponse = await api.post("/auth/login/", { username, password });
    tokenStore.setTokens(tokenResponse.data);
    const profileResponse = await api.get("/profile/");
    setUser(profileResponse.data);
  };

  const register = async (payload) => {
    await api.post("/auth/register/", payload);
  };

  const logout = () => {
    tokenStore.clear();
    setUser(null);
  };

  const value = useMemo(
    () => ({
      user,
      loading,
      login,
      logout,
      register,
      refreshUser: hydrateUser,
    }),
    [user, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
}
