import React, { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

interface AuthContextType {
  isAuthenticated: boolean;
  userRole: string | null;
  isLoadingAuth: boolean;
  userId: number | null;
  userName: string | null;
  login: (accessToken: string) => void;
  logout: (message?: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState<boolean>(true);
  const [userId, setUserId] = useState<number | null>(null);
  const [userName, setUserName] = useState<string | null>(null);
  const navigate = useNavigate();

  const parseJwt = (token: string) => {
    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
          return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
      }).join(''));
      return JSON.parse(jsonPayload);
    } catch (e) {
      console.error("Error decoding JWT", e);
      return null;
    }
  };

  const checkAuthStatus = async () => {
    console.log("AuthContext - checkAuthStatus running...");
    try {
      const response = await fetch('/api/v1/auth/verify-token', { credentials: 'include' });
      console.log("AuthContext - verify-token response status:", response.status);
      const responseText = await response.text();
      console.log("AuthContext - verify-token response text:", responseText);

      if (response.ok) {
        const data = JSON.parse(responseText);
        setIsAuthenticated(true);
        setUserRole(data.userRole);
        setUserId(data.userId);
        setUserName(data.userName);
        console.log("AuthContext - Auth verified, userRole:", data.userRole);
      } else {
        console.error("AuthContext - Failed to verify token (non-OK response):", response.status, responseText);
        setIsAuthenticated(false);
        setUserRole(null);
        setUserId(null);
        setUserName(null);
      }
    } catch (error) {
      console.error("AuthContext - Failed to verify token (network or parsing error)", error);
      setIsAuthenticated(false);
      setUserRole(null);
      setUserId(null);
      setUserName(null);
    } finally {
      setIsLoadingAuth(false);
    }
  };

  useEffect(() => {
    checkAuthStatus();
  }, []);

  const login = (accessToken: string) => {
    const decodedToken = parseJwt(accessToken);
    if (decodedToken) {
      setIsAuthenticated(true);
      setUserRole(decodedToken.role);
      setUserId(decodedToken.user_id);
      checkAuthStatus();
    } else {
      setIsAuthenticated(false);
      setUserRole(null);
      setUserId(null);
      setUserName(null);
    }
  };

  const logout = async (message?: string) => {
    try {
      await fetch('/api/v1/auth/logout', { method: 'POST', credentials: 'include' });
    } catch (error) {
      console.error("Error during logout", error);
    } finally {
      setIsAuthenticated(false);
      setUserRole(null);
      setUserId(null);
      setUserName(null);
      navigate('/login', { state: { message } });
    }
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, userRole, isLoadingAuth, userId, userName, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
