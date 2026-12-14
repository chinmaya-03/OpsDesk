import { Link, Outlet } from 'react-router';

function Layout() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center px-6 py-4">
          <Link to="/" className="text-xl font-bold text-blue-700">
            OpsDesk
          </Link>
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
