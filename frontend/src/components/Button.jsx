// The app's buttons, so every page uses the same look.
// variant: 'primary' (blue), 'secondary' (white with border) or 'danger' (red)
const VARIANT_CLASSES = {
  primary: 'bg-blue-700 text-white hover:bg-blue-800',
  secondary: 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100',
  danger: 'bg-red-600 text-white hover:bg-red-700',
};

function Button({ variant = 'primary', type = 'button', className = '', children, ...buttonProps }) {
  return (
    <button
      type={type}
      className={`rounded-md px-4 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-60 ${VARIANT_CLASSES[variant]} ${className}`}
      {...buttonProps}
    >
      {children}
    </button>
  );
}

export default Button;
