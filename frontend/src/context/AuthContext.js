import { createContext } from 'react';

// Holds { user, isCheckingSession, login, register, logout }.
// Filled in by AuthProvider, read with the useAuth() hook.
const AuthContext = createContext(null);

export default AuthContext;
