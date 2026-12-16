import { Link, NavLink, Outlet, useNavigate } from 'react-router';
import { useAuth } from '../hooks/useAuth.js';
import LiveNotifications from './LiveNotifications.jsx';

// adminOnly links are hidden from everyone else.
const NAV_LINKS = [
  { to: '/', label: 'Dashboard', adminOnly: false },
  { to: '/incidents', label: 'Incidents', adminOnly: false },
  { to: '/services', label: 'Services', adminOnly: false },
  { to: '/users', label: 'Users', adminOnly: true },
];

const getVisibleLinks = (user) => {
  return NAV_LINKS.filter((link) => {
    if (link.adminOnly) {
      return user.role === 'admin';
    }
    return true;
  });
};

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

  const handleLogout = async () => {
    logout();
    await navigate('/login');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        {/* flex-wrap lets the menu drop to a second line on narrow (phone) screens. */}
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
            <Link to="/" className="text-xl font-bold text-blue-700">
              OpsDesk
            </Link>

            {user && (
              <nav className="flex gap-1 text-sm">
                {getVisibleLinks(user).map((link) => (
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

      {/* Pop-ups for live events, only while someone is logged in. */}
      {user && <LiveNotifications />}

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {/* The matching child route's page is shown here. */}
        <Outlet />
      </main>
    </div>
  );
}

export default Layout;
