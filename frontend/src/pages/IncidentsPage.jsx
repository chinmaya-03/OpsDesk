import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { fetchIncidents } from '../api/incidents.js';
import IncidentFilters from '../components/incidents/IncidentFilters.jsx';
import IncidentTable from '../components/incidents/IncidentTable.jsx';
import Pagination from '../components/Pagination.jsx';
import { getErrorMessage } from '../utils/getErrorMessage.js';

const PAGE_SIZE = 10;

function IncidentsPage() {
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

  // Fetch again every time the filters or page in the URL change.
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
  }, [queryString]);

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
      <h1 className="text-2xl font-semibold">Incidents</h1>

      <IncidentFilters values={filterValues} onChange={handleFilterChange} onClear={handleClearFilters} />

      {result.errorMessage && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {result.errorMessage}
        </p>
      )}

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
