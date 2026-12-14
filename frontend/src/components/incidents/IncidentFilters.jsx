import { INCIDENT_STATUSES, INCIDENT_PRIORITIES, INCIDENT_SOURCES } from '../../constants/incidents.js';

const FILTERS = [
  { name: 'status', label: 'Status', options: INCIDENT_STATUSES },
  { name: 'priority', label: 'Priority', options: INCIDENT_PRIORITIES },
  { name: 'source', label: 'Source', options: INCIDENT_SOURCES },
];

// values: { status, priority, source }, where '' means "any".
function IncidentFilters({ values, onChange, onClear }) {
  const hasActiveFilter = FILTERS.some((filter) => values[filter.name] !== '');

  return (
    <div className="flex flex-wrap items-end gap-4">
      {FILTERS.map((filter) => (
        <div key={filter.name}>
          <label htmlFor={`filter-${filter.name}`} className="block text-xs font-medium text-slate-600">
            {filter.label}
          </label>
          <select
            id={`filter-${filter.name}`}
            value={values[filter.name]}
            onChange={(event) => onChange(filter.name, event.target.value)}
            className="mt-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm"
          >
            <option value="">All</option>
            {filter.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      ))}

      {hasActiveFilter && (
        <button type="button" onClick={onClear} className="pb-1.5 text-sm text-blue-700 hover:underline">
          Clear filters
        </button>
      )}
    </div>
  );
}

export default IncidentFilters;
