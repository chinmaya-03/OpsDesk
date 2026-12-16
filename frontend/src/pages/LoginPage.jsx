import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import AuthCard from '../components/AuthCard.jsx';
import FormField from '../components/FormField.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { getErrorMessage } from '../utils/getErrorMessage.js';
import { usePageTitle } from '../hooks/usePageTitle.js';

function LoginPage() {
  usePageTitle('Log in');

  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ProtectedRoute stores the page the user wanted before being sent here.
  let redirectTo = '/';
  if (location.state && location.state.from) {
    redirectTo = location.state.from;
  }

  // Already logged in: nothing to do on this page.
  if (user) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault(); // stop the browser from reloading the page
    setErrorMessage('');
    setIsSubmitting(true);

    try {
      await login(email, password);
      await navigate(redirectTo, { replace: true });
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
      setIsSubmitting(false);
    }
  };

  return (
    <AuthCard title="Log in to OpsDesk" errorMessage={errorMessage}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField id="email" label="Email" type="email" autoComplete="email" required value={email} onChange={setEmail} />
        <FormField
          id="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={setPassword}
        />

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
        >
          {isSubmitting ? 'Logging in...' : 'Log in'}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-slate-600">
        No account yet?{' '}
        <Link to="/register" className="text-blue-700 hover:underline">
          Create one
        </Link>
      </p>
    </AuthCard>
  );
}

export default LoginPage;
