import { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  // Keep full user profile in memory only (never persist plaintext email/addresses to localStorage)
  const [user, setUser] = useState(null);
  const [adminUser, setAdminUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    localStorage.removeItem('tmf_user');
    localStorage.removeItem('tmf_admin_user');
    const verifySessions = async () => {
      const token = localStorage.getItem('tmf_token');
      if (token) {
        try {
          const { data } = await api.get('/auth/profile');
          setUser(data.user);
        } catch {
          localStorage.removeItem('tmf_token');
          setUser(null);
        }
      }

      const adminToken = localStorage.getItem('tmf_admin_token');
      if (adminToken) {
        try {
          const { data } = await api.get('/auth/profile', {
            headers: { Authorization: `Bearer ${adminToken}` },
          });
          if (data.user?.role === 'admin') {
            setAdminUser(data.user);
          } else {
            localStorage.removeItem('tmf_admin_token');
            setAdminUser(null);
          }
        } catch {
          localStorage.removeItem('tmf_admin_token');
          setAdminUser(null);
        }
      }
      setLoading(false);
    };

    verifySessions();
  }, []);

  const loginCustomer = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('tmf_token', data.token);
    setUser(data.user);
    return data.user;
  };

  const registerCustomer = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    localStorage.setItem('tmf_token', data.token);
    setUser(data.user);
    return data.user;
  };

  const loginAdmin = async (email, password) => {
    const { data } = await api.post('/auth/admin/login', { email, password });
    localStorage.setItem('tmf_admin_token', data.token);
    setAdminUser(data.user);
    return data.user;
  };

  const logoutCustomer = () => {
    localStorage.removeItem('tmf_token');
    localStorage.removeItem('tmf_user');
    setUser(null);
  };

  const logoutAdmin = () => {
    localStorage.removeItem('tmf_admin_token');
    localStorage.removeItem('tmf_admin_user');
    setAdminUser(null);
  };

  const updateAdminSession = (token, nextAdminUser) => {
    if (token) {
      localStorage.setItem('tmf_admin_token', token);
    }
    if (nextAdminUser) {
      setAdminUser(nextAdminUser);
    }
  };

  const refreshProfile = async () => {
    const { data } = await api.get('/auth/profile');
    setUser(data.user);
    return data.user;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        adminUser,
        loading,
        isAuthenticated: Boolean(user),
        isAdminAuthenticated: Boolean(adminUser && adminUser.role === 'admin'),
        loginCustomer,
        registerCustomer,
        loginAdmin,
        logoutCustomer,
        logoutAdmin,
        updateAdminSession,
        refreshProfile,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
