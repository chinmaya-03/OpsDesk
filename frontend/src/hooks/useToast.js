import { useContext } from 'react';
import ToastContext from '../context/ToastContext.js';

// const showToast = useToast();
// showToast({ message: 'Saved!', type: 'success' });
export const useToast = () => {
  const showToast = useContext(ToastContext);

  if (showToast === null) {
    throw new Error('useToast must be used inside <ToastProvider>');
  }

  return showToast;
};
