import { Outlet } from 'react-router';
import { useAuth } from '../hooks/useAuth.js';

// Wraps admin-only pages. It sits inside ProtectedRoute, so we already know someone is logged in.
// The API refuses non-admins anyway; this just shows a clear message instead of a broken page.
function AdminRoute() {
  const { user } = useAuth();

  if (user.role !== 'admin') {
    return (
      <div className="py-16 text-center">
        <h1 className="text-2xl font-semibold text-slate-800">Admins only</h1>
        <p className="mt-2 text-slate-600">You do not have permission to view this page.</p>
      </div>
    );
  }

  return <Outlet />;
}

export default AdminRoute;
