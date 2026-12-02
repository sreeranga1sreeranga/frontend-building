import { createContext, useContext, useState } from "react";
import API_BASE_URL from "../services/api";

const AuthContext = createContext(null);

function parseJwtRole(token) {
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return payload.role || (payload.is_admin ? "admin" : "user");
  } catch {
    return "user";
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("access_token"));
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("ra_user") || "null");
    } catch {
      return null;
    }
  });

  const login = (accessToken, refreshToken = null, userProfile = null) => {
    if (accessToken) {
      localStorage.setItem("access_token", accessToken);
      setToken(accessToken);
    }
    if (refreshToken) {
      localStorage.setItem("refresh_token", refreshToken);
    }
    const resolvedUser = userProfile || {
      role: accessToken ? parseJwtRole(accessToken) : "user",
    };
    localStorage.setItem("ra_user", JSON.stringify(resolvedUser));
    setUser(resolvedUser);
  };

  const logout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("ra_user");
    setToken(null);
    setUser(null);
  };

  const role = (user?.role || (token ? parseJwtRole(token) : "user")).toLowerCase();

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        role,
        isAdmin: role === "admin",
        isAuthenticated: Boolean(token),
        login,
        logout,
        apiBaseUrl: API_BASE_URL,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}