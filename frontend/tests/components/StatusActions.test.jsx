import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import StatusActions from '../../src/components/incidents/StatusActions.jsx';
import { changeIncidentStatus } from '../../src/api/incidents.js';

// Replace the real API call with a fake one: no server is needed, and each test decides the answer.
vi.mock('../../src/api/incidents.js', () => ({
  changeIncidentStatus: vi.fn(),
}));

const engineer = { _id: 'engineer-1', role: 'engineer' };
const reporter = { _id: 'user-1', role: 'user' };

const makeIncident = (status, assignedTo = engineer) => {
  return { _id: 'incident-1', status, reportedBy: reporter, assignedTo };
};

beforeEach(() => {
  vi.mocked(changeIncidentStatus).mockReset();
});

describe('StatusActions', () => {
  it('sends the new status and hands the updated incident to the page', async () => {
    const updatedIncident = makeIncident('resolved');
    vi.mocked(changeIncidentStatus).mockResolvedValue(updatedIncident);
    const onUpdated = vi.fn();

    render(<StatusActions incident={makeIncident('in_progress')} user={engineer} onUpdated={onUpdated} />);
    await userEvent.click(screen.getByRole('button', { name: 'Mark resolved' }));

    expect(changeIncidentStatus).toHaveBeenCalledWith('incident-1', 'resolved');
    expect(onUpdated).toHaveBeenCalledWith(updatedIncident);
  });

  it('shows the server error when the change fails', async () => {
    vi.mocked(changeIncidentStatus).mockRejectedValue({
      response: { data: { message: 'You are not allowed to make this status change' } },
    });

    render(<StatusActions incident={makeIncident('in_progress')} user={engineer} onUpdated={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Mark resolved' }));

    expect(await screen.findByText('You are not allowed to make this status change')).toBeInTheDocument();
  });

  it('explains why there are no buttons', () => {
    render(<StatusActions incident={makeIncident('open', null)} user={reporter} onUpdated={vi.fn()} />);

    expect(screen.getByText('Waiting for an engineer to be assigned.')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
