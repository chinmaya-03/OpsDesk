const STATUS_STYLES = {
  up: { label: 'Up', className: 'bg-green-100 text-green-800' },
  down: { label: 'Down', className: 'bg-red-600 text-white' },
  unknown: { label: 'Not checked yet', className: 'bg-slate-100 text-slate-600' },
};

function ServiceStatusBadge({ status }) {
  const style = STATUS_STYLES[status];

  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${style.className}`}>
      {style.label}
    </span>
  );
}

export default ServiceStatusBadge;
