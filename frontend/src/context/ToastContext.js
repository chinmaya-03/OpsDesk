import { createContext } from 'react';

// Holds the showToast() function. Filled in by ToastProvider, read with the useToast() hook.
const ToastContext = createContext(null);

export default ToastContext;
