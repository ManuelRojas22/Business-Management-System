'use client';

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { api } from '@/lib/api';
import { RegisterInput, LoginInput, AuthState } from '@/types/auth';

interface AuthContextType extends AuthState {
  login: (data: LoginInput) => Promise<void>;
  register: (data: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    isAuthenticated: false,
    isLoading: true,
    error: null,
  });

  const clearError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }));
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const user = await api.getMe();
      setState((prev) => ({ ...prev, user, isAuthenticated: true, isLoading: false }));
    } catch {
      setState((prev) => ({ ...prev, user: null, isAuthenticated: false, isLoading: false }));
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (data: LoginInput) => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      const { user, accessToken, refreshToken } = await api.login(data);
      api.setTokens({ accessToken, refreshToken });
      setState({ user, isAuthenticated: true, isLoading: false, error: null });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Login failed';
      setState((prev) => ({ ...prev, isLoading: false, error: message }));
      throw error;
    }
  }, []);

  const register = useCallback(async (data: RegisterInput) => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      const { user, accessToken, refreshToken } = await api.register(data);
      api.setTokens({ accessToken, refreshToken });
      setState({ user, isAuthenticated: true, isLoading: false, error: null });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Registration failed';
      setState((prev) => ({ ...prev, isLoading: false, error: message }));
      throw error;
    }
  }, []);

  const logout = useCallback(async () => {
    setState((prev) => ({ ...prev, isLoading: true }));
    try {
      await api.logout();
      api.clearTokens();
      setState({ user: null, isAuthenticated: false, isLoading: false, error: null });
    } catch {
      api.clearTokens();
      setState({ user: null, isAuthenticated: false, isLoading: false, error: null });
    }
  }, []);

  return (
    <AuthContext.Provider value={{ ...state, login, register, logout, refreshUser, clearError }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}