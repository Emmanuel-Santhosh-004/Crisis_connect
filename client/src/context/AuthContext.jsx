import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { authApi } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [volunteer, setVolunteer] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem("cc_token");
    if (!token) {
      setUser(null);
      setVolunteer(null);
      setLoading(false);
      return null;
    }

    try {
      const data = await authApi.me();
      setUser(data.user);
      setVolunteer(data.volunteer || null);
      return data.user;
    } catch {
      localStorage.removeItem("cc_token");
      setUser(null);
      setVolunteer(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  async function login(email, password) {
    const data = await authApi.login({ email, password });
    localStorage.setItem("cc_token", data.token);
    setUser(data.user);
    await refreshUser();
    return data.user;
  }

  async function register(payload) {
    return authApi.register(payload);
  }

  function logout() {
    localStorage.removeItem("cc_token");
    setUser(null);
    setVolunteer(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        volunteer,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === "admin",
        login,
        register,
        logout,
        refreshUser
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
