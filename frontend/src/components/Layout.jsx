import { Link, NavLink, Outlet, useNavigate } from 'react-router';
import { useAuth } from '../hooks/useAuth.js';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/incidents', label: 'Incidents' },
];

// NavLink tells us whether its page is the one currently open, so we can highlight it.
const getNavLinkClass = ({ isActive }) => {
  if (isActive) {
    return 'rounded-md bg-blue-50 px-3 py-1.5 font-medium text-blue-700';
  }
  return 'rounded-md px-3 py-1.5 text-slate-600 hover:bg-slate-100';
};

function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-8">
            <Link to="/" className="text-xl font-bold text-blue-700">
              OpsDesk
            </Link>

            {user && (
              <nav className="flex gap-1 text-sm">
                {NAV_LINKS.map((link) => (
                  <NavLink key={link.to} to={link.to} end={link.to === '/'} className={getNavLinkClass}>
                    {link.label}
                  </NavLink>
                ))}
              </nav>
            )}
          </div>

          {user && (
            <div className="flex items-center gap-4 text-sm">
              <span className="text-slate-700">
                {user.name}
                <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium capitalize text-slate-600">
                  {user.role}
                </span>
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-md border border-slate-300 px-3 py-1.5 hover:bg-slate-100"
              >
                Log out
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        {/* The matching child route's page is shown here. */}
        <Outlet />
      </main>
    </div>
  );
}

export default Layout;
