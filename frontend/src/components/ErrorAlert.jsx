// A red message box. Shows nothing when there is no message.
function ErrorAlert({ message }) {
  if (!message) {
    return null;
  }

  return (
    <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
      {message}
    </p>
  );
}

export default ErrorAlert;
