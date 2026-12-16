import { useEffect, useState } from 'react';
import { fetchIncidents, fetchIncidentStats } from '../api/incidents.js';
import { fetchServices } from '../api/services.js';
import Card from '../components/Card.jsx';
import ErrorAlert from '../components/ErrorAlert.jsx';
import DailyIncidentsChart from '../components/dashboard/DailyIncidentsChart.jsx';
import PriorityChart from '../components/dashboard/PriorityChart.jsx';
import RecentIncidents from '../components/dashboard/RecentIncidents.jsx';
import ServiceHealthList from '../components/dashboard/ServiceHealthList.jsx';
import StatTile from '../components/dashboard/StatTile.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useSocketEvent } from '../hooks/useSocketEvent.js';
import { getErrorMessage } from '../utils/getErrorMessage.js';
import { usePageTitle } from '../hooks/usePageTitle.js';

// The user's own time zone (e.g. 'Asia/Kolkata'), so "per day" matches their calendar.
const USER_TIME_ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;

// Loads everything the dashboard shows. The three requests don't depend on each other,
// so Promise.all sends them at the same time instead of one after another.
const loadDashboardData = async () => {
  const [stats, recentResult, services] = await Promise.all([
    fetchIncidentStats(USER_TIME_ZONE),
    fetchIncidents({ limit: 5 }),
    fetchServices(),
  ]);

  return { stats, recentIncidents: recentResult.incidents, services };
};

function DashboardPage() {
  usePageTitle('Dashboard');

  const { user } = useAuth();

  const [data, setData] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  // Any live change can move the numbers, so reload the dashboard on all of them.
  const [refreshCount, setRefreshCount] = useState(0);
  const refreshDashboard = () => {
    setRefreshCount((count) => count + 1);
  };
  useSocketEvent('incident:created', refreshDashboard);
  useSocketEvent('incident:updated', refreshDashboard);
  useSocketEvent('service:status', refreshDashboard);

  useEffect(() => {
    let isCancelled = false;

    loadDashboardData()
      .then((loadedData) => {
        if (isCancelled) {
          return;
        }
        setData(loadedData);
      })
      .catch((error) => {
        if (isCancelled) {
          return;
        }
        setErrorMessage(getErrorMessage(error));
      });

    return () => {
      isCancelled = true;
    };
  }, [refreshCount]);

  if (errorMessage) {
    return <ErrorAlert message={errorMessage} />;
  }

  if (data === null) {
    return <p className="text-slate-500">Loading dashboard...</p>;
  }

  const { stats, recentIncidents, services } = data;
  const servicesDown = services.filter((service) => service.status === 'down').length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="mt-1 text-slate-600">Welcome back, {user.name}. Here is your overview.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile label="Open" value={stats.byStatus.open} linkTo="/incidents?status=open" />
        <StatTile label="In progress" value={stats.byStatus.in_progress} linkTo="/incidents?status=in_progress" />
        <StatTile label="Resolved, awaiting close" value={stats.byStatus.resolved} linkTo="/incidents?status=resolved" />
        <StatTile label="Services down" value={servicesDown} linkTo="/services" isAlert />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Active incidents by priority">
          <PriorityChart countsByPriority={stats.activeByPriority} />
        </Card>
        <Card title="New incidents, last 14 days">
          <DailyIncidentsChart days={stats.createdPerDay} />
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Recent incidents">
          <RecentIncidents incidents={recentIncidents} />
        </Card>
        <Card title="Service health">
          <ServiceHealthList services={services} />
        </Card>
      </div>
    </div>
  );
}

export default DashboardPage;
