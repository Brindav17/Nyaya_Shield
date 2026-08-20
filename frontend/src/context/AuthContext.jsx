import { createContext, useContext, useState, useCallback } from "react";
import { authApi, setAuthToken } from "../api";

const AuthContext = createContext(null);

// The access/refresh tokens live only in this component's React state
// (never localStorage/sessionStorage) per the app's security requirements —
// a page refresh intentionally logs the user out. Display-only profile info
// (name/phone) is still cached in localStorage by the pages that already
// did that, which is a separate, lower-stakes concern than the JWT itself.
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [refreshToken, setRefreshToken] = useState(null);

  const applyTokens = useCallback((tokens, profile) => {
    setAuthToken(tokens.access_token);
    setRefreshToken(tokens.refresh_token);
    setUser(profile);
  }, []);

  const register = useCallback(async ({ name, email, password, phone }) => {
    const tokens = await authApi.register({ name, email, password, phone });
    applyTokens(tokens, null);
    const profile = await authApi.profile();
    setUser(profile);
    return profile;
  }, [applyTokens]);

  const login = useCallback(async ({ email, password }) => {
    const tokens = await authApi.login({ email, password });
    applyTokens(tokens, null);
    const profile = await authApi.profile();
    setUser(profile);
    return profile;
  }, [applyTokens]);

  const logout = useCallback(() => {
    setAuthToken(null);
    setRefreshToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, setUser, register, login, logout, isAuthenticated: !!user, refreshToken }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components -- small hook, not worth a separate file
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
