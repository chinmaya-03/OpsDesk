import { useEffect, useState } from 'react';
import AuthContext from './AuthContext.js';
import { TOKEN_STORAGE_KEY, setUnauthorizedHandler } from '../api/client.js';
import { loginRequest, registerRequest, fetchCurrentUser } from '../api/auth.js';

function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  // A saved token from an earlier visit must be checked with the server before we trust it.
  // Until that answer arrives we don't know if the user is logged in, so pages wait.
  const [isCheckingSession, setIsCheckingSession] = useState(() => {
    return localStorage.getItem(TOKEN_STORAGE_KEY) !== null;
  });

  // If any API call later says our token is no longer valid, log out.
  // Clearing `user` makes ProtectedRoute send the user to the login page.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      setUser(null);
    });
  }, []);

  useEffect(() => {
    if (!isCheckingSession) {
      return;
    }

    // If this effect is cleaned up before the answer arrives, the answer is out of date
    // and must be ignored. Otherwise a late reply could log the user back in after logout.
    // (In development React runs effects twice on purpose, which makes this easy to hit.)
    let isCancelled = false;

    fetchCurrentUser()
      .then((currentUser) => {
        if (isCancelled) {
          return;
        }
        setUser(currentUser);
        setIsCheckingSession(false);
      })
      .catch(() => {
        if (isCancelled) {
          return;
        }
        // Expired or invalid token: forget it and continue as logged out.
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        setIsCheckingSession(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [isCheckingSession]);

  const login = async (email, password) => {
    const { user: loggedInUser, token } = await loginRequest(email, password);
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
    setUser(loggedInUser);
  };

  // The register endpoint does not return a token, so we log in right after signing up.
  const register = async ({ name, email, password }) => {
    await registerRequest({ name, email, password });
    await login(email, password);
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setUser(null);
  };

  const value = { user, isCheckingSession, login, register, logout };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export default AuthProvider;
