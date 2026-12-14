import { useContext } from 'react';
import AuthContext from '../context/AuthContext.js';

// Any component can call useAuth() to get the logged-in user and the login/logout functions.
export const useAuth = () => {
  const auth = useContext(AuthContext);

  if (auth === null) {
    throw new Error('useAuth must be used inside <AuthProvider>');
  }

  return auth;
};
