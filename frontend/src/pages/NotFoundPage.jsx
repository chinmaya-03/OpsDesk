import { Link } from 'react-router';
import { usePageTitle } from '../hooks/usePageTitle.js';

function NotFoundPage() {
  usePageTitle('Page not found');

  return (
    <div className="py-16 text-center">
      <h1 className="text-4xl font-bold text-slate-800">404</h1>
      <p className="mt-2 text-slate-600">This page does not exist.</p>
      <Link to="/" className="mt-6 inline-block text-blue-700 hover:underline">
        Back to home
      </Link>
    </div>
  );
}

export default NotFoundPage;
