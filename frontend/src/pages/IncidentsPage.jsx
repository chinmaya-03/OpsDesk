import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { fetchIncidents } from '../api/incidents.js';
import ErrorAlert from '../components/ErrorAlert.jsx';
import { useSocketEvent } from '../hooks/useSocketEvent.js';
import IncidentFilters from '../components/incidents/IncidentFilters.jsx';
import IncidentTable from '../components/incidents/IncidentTable.jsx';
import Pagination from '../components/Pagination.jsx';
import { getErrorMessage } from '../utils/getErrorMessage.js';
import { usePageTitle } from '../hooks/usePageTitle.js';

const PAGE_SIZE = 10;

function IncidentsPage() {
  usePageTitle('Incidents');

  // Filters and page number live in the URL (/incidents?status=open&page=2), so the
  // back button works and a filtered list can be bookmarked or shared.
  const [searchParams, setSearchParams] = useSearchParams();
  const queryString = searchParams.toString();

  // `loadedFor` remembers which URL these results belong to.
  const [result, setResult] = useState({
    loadedFor: null,
    incidents: [],
    pagination: null,
    errorMessage: '',
  });

  // Goes up by one whenever the server says an incident was created or changed.
  // It is listed in the effect below, so a change makes the list load again.
  const [refreshCount, setRefreshCount] = useState(0);
  const refreshList = () => {
    setRefreshCount((count) => count + 1);
  };
  useSocketEvent('incident:created', refreshList);
  useSocketEvent('incident:updated', refreshList);

  // Fetch again every time the filters or page in the URL change (or a live update arrives).
  useEffect(() => {
    let isCancelled = false;

    const params = Object.fromEntries(new URLSearchParams(queryString));
    params.limit = PAGE_SIZE;

    fetchIncidents(params)
      .then(({ incidents, pagination }) => {
        if (isCancelled) {
          return;
        }
        setResult({ loadedFor: queryString, incidents, pagination, errorMessage: '' });
      })
      .catch((error) => {
        if (isCancelled) {
          return;
        }
        setResult({ loadedFor: queryString, incidents: [], pagination: null, errorMessage: getErrorMessage(error) });
      });

    // A newer request replaces this one, so ignore this one's answer.
    return () => {
      isCancelled = true;
    };
  }, [queryString, refreshCount]);

  // Still loading if the results on screen are for a different URL than the current one.
  const isLoading = result.loadedFor !== queryString;

  const filterValues = {
    status: searchParams.get('status') || '',
    priority: searchParams.get('priority') || '',
    source: searchParams.get('source') || '',
  };

  const handleFilterChange = (name, value) => {
    const nextParams = new URLSearchParams(searchParams);
    if (value === '') {
      nextParams.delete(name);
    } else {
      nextParams.set(name, value);
    }
    // Page 3 of the old results means nothing for a new filter, so start again at page 1.
    nextParams.delete('page');
    setSearchParams(nextParams);
  };

  const handleClearFilters = () => {
    setSearchParams({});
  };

  const handlePageChange = (page) => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('page', String(page));
    setSearchParams(nextParams);
  };

  const hasIncidents = result.incidents.length > 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Incidents</h1>
        <Link to="/incidents/new" className="rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800">
          Report incident
        </Link>
      </div>

      <IncidentFilters values={filterValues} onChange={handleFilterChange} onClear={handleClearFilters} />

      <ErrorAlert message={result.errorMessage} />

      {isLoading && !hasIncidents && <p className="text-slate-500">Loading incidents...</p>}

      {!isLoading && !hasIncidents && !result.errorMessage && (
        <p className="rounded-lg border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-slate-500">
          No incidents found.
        </p>
      )}

      {hasIncidents && (
        // Old results stay visible (faded) while new ones load, so the page doesn't jump.
        <div className={isLoading ? 'space-y-4 opacity-50' : 'space-y-4'}>
          <IncidentTable incidents={result.incidents} />
          <Pagination pagination={result.pagination} onPageChange={handlePageChange} />
        </div>
      )}
    </div>
  );
}

export default IncidentsPage;
