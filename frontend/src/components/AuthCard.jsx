import ErrorAlert from './ErrorAlert.jsx';

// The centered white box shared by the login and register pages.
function AuthCard({ title, errorMessage, children }) {
  return (
    <div className="mx-auto mt-8 max-w-sm rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <h1 className="text-xl font-semibold">{title}</h1>

      {errorMessage && (
        <div className="mt-4">
          <ErrorAlert message={errorMessage} />
        </div>
      )}

      <div className="mt-4">{children}</div>
    </div>
  );
}

export default AuthCard;
