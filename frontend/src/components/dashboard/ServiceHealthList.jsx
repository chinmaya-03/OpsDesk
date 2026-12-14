import ServiceStatusBadge from '../services/ServiceStatusBadge.jsx';

// Down services first, because those are the ones that need attention.
const STATUS_ORDER = { down: 0, unknown: 1, up: 2 };

function ServiceHealthList({ services }) {
  if (services.length === 0) {
    return <p className="text-sm text-slate-500">No services are being watched yet.</p>;
  }

  const sortedServices = [...services].sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status]);

  return (
    <ul className="divide-y divide-slate-100">
      {sortedServices.map((service) => (
        <li key={service._id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
          <div className="min-w-0">
            <p className="truncate font-medium text-slate-900">{service.name}</p>
            {service.lastError && <p className="truncate text-xs text-red-700">{service.lastError}</p>}
          </div>
          <ServiceStatusBadge status={service.status} />
        </li>
      ))}
    </ul>
  );
}

export default ServiceHealthList;
