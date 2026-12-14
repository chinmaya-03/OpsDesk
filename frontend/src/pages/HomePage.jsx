import { useEffect, useState } from 'react';
import { getHealth } from '../api/health.js';
import { useAuth } from '../hooks/useAuth.js';

function HomePage() {
  const { user } = useAuth();
  const [health, setHealth] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  // Runs once, when the page first appears.
  useEffect(() => {
    getHealth()
      .then((data) => {
        setHealth(data);
      })
      .catch(() => {
        setErrorMessage('Cannot reach the OpsDesk API. Is the backend running on port 5000?');
      });
  }, []);

  const isLoading = health === null && errorMessage === '';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Welcome, {user.name}</h1>
        <p className="mt-1 text-slate-600">IT service management and incident tracking.</p>
      </div>

      <section className="max-w-md rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-medium uppercase tracking-wide text-slate-500">API status</h2>

        {isLoading && <p className="mt-3 text-slate-500">Checking...</p>}

        {errorMessage && <p className="mt-3 text-red-600">{errorMessage}</p>}

        {health && (
          <dl className="mt-3 space-y-1 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-500">Status</dt>
              <dd className={health.status === 'ok' ? 'font-medium text-green-600' : 'font-medium text-amber-600'}>
                {health.status}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Database</dt>
              <dd>{health.database}</dd>
            </div>
          </dl>
        )}
      </section>
    </div>
  );
}

export default HomePage;
