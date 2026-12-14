import { useEffect, useState } from 'react';
import { fetchServices } from '../api/services.js';
import Button from '../components/Button.jsx';
import ErrorAlert from '../components/ErrorAlert.jsx';
import AddServiceForm from '../components/services/AddServiceForm.jsx';
import ServiceActions from '../components/services/ServiceActions.jsx';
import ServiceStatusBadge from '../components/services/ServiceStatusBadge.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useSocketEvent } from '../hooks/useSocketEvent.js';
import { formatDateTime } from '../utils/formatDate.js';
import { getErrorMessage } from '../utils/getErrorMessage.js';
import { usePageTitle } from '../hooks/usePageTitle.js';

const countByStatus = (services, status) => {
  return services.filter((service) => service.status === status).length;
};

function ServicesPage() {
  usePageTitle('Services');

  const { user } = useAuth();
  const isAdmin = user.role === 'admin';

  const [services, setServices] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [isAddFormOpen, setIsAddFormOpen] = useState(false);

  // Reload when the background monitor reports a service going up or down.
  const [refreshCount, setRefreshCount] = useState(0);
  useSocketEvent('service:status', () => {
    setRefreshCount((count) => count + 1);
  });

  useEffect(() => {
    let isCancelled = false;

    fetchServices()
      .then((loadedServices) => {
        if (isCancelled) {
          return;
        }
        setServices(loadedServices);
        setIsLoading(false);
      })
      .catch((error) => {
        if (isCancelled) {
          return;
        }
        setErrorMessage(getErrorMessage(error));
        setIsLoading(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [refreshCount]);

  // The three helpers below update our list after an admin action, without reloading everything.
  // They use the "updater" form of setServices, which receives the latest list.

  const handleServiceAdded = (newService) => {
    setServices((currentServices) => {
      const updatedList = [...currentServices, newService];
      // Keep the same A-Z order the API uses.
      updatedList.sort((a, b) => a.name.localeCompare(b.name));
      return updatedList;
    });
  };

  const handleServiceChanged = (changedService) => {
    setServices((currentServices) => {
      return currentServices.map((service) => {
        if (service._id === changedService._id) {
          return changedService;
        }
        return service;
      });
    });
  };

  const handleServiceDeleted = (deletedId) => {
    setServices((currentServices) => {
      return currentServices.filter((service) => service._id !== deletedId);
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Services</h1>
          {!isLoading && (
            <p className="mt-1 text-sm text-slate-600">
              {countByStatus(services, 'up')} up Â· {countByStatus(services, 'down')} down Â·{' '}
              {countByStatus(services, 'unknown')} not checked yet
            </p>
          )}
        </div>
        {isAdmin && !isAddFormOpen && <Button onClick={() => setIsAddFormOpen(true)}>Add service</Button>}
      </div>

      {isAddFormOpen && <AddServiceForm onAdded={handleServiceAdded} onClose={() => setIsAddFormOpen(false)} />}

      <ErrorAlert message={errorMessage} />

      {isLoading && <p className="text-slate-500">Loading services...</p>}

      {!isLoading && services.length === 0 && !errorMessage && (
        <p className="rounded-lg border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-slate-500">
          No services are being watched yet.
        </p>
      )}

      {services.length > 0 && (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-medium uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Last check</th>
                <th className="px-4 py-3">Problem</th>
                {isAdmin && <th className="px-4 py-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {services.map((service) => (
                <tr key={service._id} className={service.isMonitored ? '' : 'bg-slate-50 text-slate-500'}>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">{service.name}</div>
                    <div className="break-all font-mono text-xs text-slate-500">{service.url}</div>
                    {service.description && <div className="mt-1 text-xs text-slate-600">{service.description}</div>}
                  </td>
                  <td className="px-4 py-3">
                    <ServiceStatusBadge status={service.status} />
                    {!service.isMonitored && <div className="mt-1 text-xs text-slate-500">Monitoring paused</div>}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                    {service.lastCheckedAt ? formatDateTime(service.lastCheckedAt) : 'Never'}
                    {service.lastResponseTimeMs !== null && (
                      <div className="text-xs text-slate-500">{service.lastResponseTimeMs} ms</div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-red-700">{service.lastError}</td>
                  {isAdmin && (
                    <td className="px-4 py-3">
                      <ServiceActions service={service} onChanged={handleServiceChanged} onDeleted={handleServiceDeleted} />
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default ServicesPage;
