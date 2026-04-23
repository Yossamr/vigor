import React, { createContext, useContext, useState, ReactNode } from 'react';

export type Role = 'ADMIN' | 'RECEPTIONIST';

export interface User {
  id: string;
  username: string;
  name: string;
  role: Role;
}

interface AuthContextType {
  user: User | null;
  login: (u: User) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  // Start with null to force login
  const [user, setUser] = useState<User | null>(null);

  const login = (u: User) => {
    setUser(u);
  };

  const logout = () => {
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
