import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router';
import AdminRoute from './components/AdminRoute.jsx';
import Layout from './components/Layout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import IncidentDetailPage from './pages/IncidentDetailPage.jsx';
import IncidentsPage from './pages/IncidentsPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import ReportIncidentPage from './pages/ReportIncidentPage.jsx';
import ServicesPage from './pages/ServicesPage.jsx';
import UsersPage from './pages/UsersPage.jsx';

// The dashboard uses the large chart library (Recharts). Loading it "lazily" puts it in a
// separate file that the browser downloads only when the dashboard is opened, so the
// login page and the rest of the app start faster.
const DashboardPage = lazy(() => import('./pages/DashboardPage.jsx'));

function App() {
  return (
    <Routes>
      {/* Every page inside Layout gets the same header. */}
      <Route element={<Layout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Pages inside ProtectedRoute need a logged-in user. */}
        <Route element={<ProtectedRoute />}>
          <Route
            path="/"
            element={
              // Suspense shows the fallback while the dashboard's file is downloading.
              <Suspense fallback={<p className="text-slate-500">Loading dashboard...</p>}>
                <DashboardPage />
              </Suspense>
            }
          />
          <Route path="/incidents" element={<IncidentsPage />} />
          {/* React Router picks the most specific match, so "new" is never treated as an :id. */}
          <Route path="/incidents/new" element={<ReportIncidentPage />} />
          <Route path="/incidents/:id" element={<IncidentDetailPage />} />
          <Route path="/services" element={<ServicesPage />} />

          {/* Pages inside AdminRoute are for admins only. */}
          <Route element={<AdminRoute />}>
            <Route path="/users" element={<UsersPage />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

export default App;
