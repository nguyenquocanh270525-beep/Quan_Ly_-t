import React, { createContext, useContext, useState, useEffect } from "react";
import { getDB, initDatabase } from "../services/storageService";
import { Alert, Button, Spin } from "antd";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("PHONE_STORE_CURRENT_USER");
    return saved ? JSON.parse(saved) : null;
  });

  useEffect(() => {
    let active = true;
    initDatabase(false).then(() => { if (active) { setReady(true); setError(""); } })
      .catch(err => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [attempt]);

  const login = (username, password) => {
    const db = getDB();
    const found = db?.users?.find(
      (u) =>
        u.username === username.trim() &&
        u.password === password &&
        u.status === "ACTIVE"
    );
    if (!found) {
      throw new Error("Sai tên đăng nhập, mật khẩu hoặc tài khoản bị khóa");
    }
    const sessionUser = {
      user_id: found.user_id,
      username: found.username,
      role: found.role,
      full_name: found.full_name,
    };
    setUser(sessionUser);
    localStorage.setItem("PHONE_STORE_CURRENT_USER", JSON.stringify(sessionUser));
    return sessionUser;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("PHONE_STORE_CURRENT_USER");
  };

  if (!ready) return <div style={{ padding: 48 }}>{error ? <Alert type="error" title={error} action={<Button onClick={() => setAttempt(value => value + 1)}>Thử lại</Button>} /> : <Spin description="Đang chuẩn bị dữ liệu demo..." />}</div>;

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
