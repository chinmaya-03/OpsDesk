import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router';
import IncidentsPage from '../../src/pages/IncidentsPage.jsx';
import { fetchIncidents } from '../../src/api/incidents.js';

vi.mock('../../src/api/incidents.js', () => ({
  fetchIncidents: vi.fn(),
}));

const sampleIncident = {
  _id: 'incident-1',
  incidentNumber: 'INC-0001',
  title: 'VPN keeps dropping',
  status: 'open',
  priority: 'P2',
  source: 'user',
  reportedBy: { name: 'Ravi' },
  assignedTo: null,
  createdAt: '2026-12-14T10:00:00.000Z',
};

// Shows the current URL on screen, so tests can check that filters end up in it.
function CurrentUrl() {
  const location = useLocation();
  return <output aria-label="current url">{location.pathname + location.search}</output>;
}

const renderPage = (startAt) => {
  render(
    <MemoryRouter initialEntries={[startAt]}>
      <IncidentsPage />
      <CurrentUrl />
    </MemoryRouter>
  );
};

beforeEach(() => {
  vi.mocked(fetchIncidents).mockReset();
  vi.mocked(fetchIncidents).mockResolvedValue({
    incidents: [sampleIncident],
    pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
  });
});

describe('IncidentsPage', () => {
  it('loads the incidents using the filters from the URL', async () => {
    renderPage('/incidents?status=open');

    expect(await screen.findByText('VPN keeps dropping')).toBeInTheDocument();
    expect(fetchIncidents).toHaveBeenCalledWith({ status: 'open', limit: 10 });
  });

  it('a new filter goes into the URL, resets the page and loads again', async () => {
    renderPage('/incidents?page=3');
    await screen.findByText('VPN keeps dropping');

    await userEvent.selectOptions(screen.getByLabelText('Priority'), 'P1');

    expect(screen.getByLabelText('current url')).toHaveTextContent('/incidents?priority=P1');
    expect(fetchIncidents).toHaveBeenLastCalledWith({ priority: 'P1', limit: 10 });
  });

  it('says so when nothing matches', async () => {
    vi.mocked(fetchIncidents).mockResolvedValue({
      incidents: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
    });

    renderPage('/incidents');

    expect(await screen.findByText('No incidents found.')).toBeInTheDocument();
  });

  it('shows an error when the server cannot be reached', async () => {
    vi.mocked(fetchIncidents).mockRejectedValue({ request: {} });

    renderPage('/incidents');

    expect(await screen.findByText('Cannot reach the server. Please try again.')).toBeInTheDocument();
  });
});
