// The centered white box shared by the login and register pages.
function AuthCard({ title, errorMessage, children }) {
  return (
    <div className="mx-auto mt-8 max-w-sm rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <h1 className="text-xl font-semibold">{title}</h1>

      {errorMessage && (
        <p role="alert" className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {errorMessage}
        </p>
      )}

      <div className="mt-4">{children}</div>
    </div>
  );
}

export default AuthCard;
