import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AuthProvider from '../../src/context/AuthProvider.jsx';
import { useAuth } from '../../src/hooks/useAuth.js';
import { TOKEN_STORAGE_KEY } from '../../src/api/client.js';
import { loginRequest, fetchCurrentUser } from '../../src/api/auth.js';

// Fake server calls, so we control every answer.
vi.mock('../../src/api/auth.js', () => ({
  loginRequest: vi.fn(),
  registerRequest: vi.fn(),
  fetchCurrentUser: vi.fn(),
}));

// A tiny component that shows what AuthProvider knows and offers its buttons.
function ShowAuth() {
  const { user, isCheckingSession, login, logout } = useAuth();

  if (isCheckingSession) {
    return <p>Checking session...</p>;
  }

  return (
    <div>
      <p>{user ? `Logged in as ${user.name}` : 'Logged out'}</p>
      <button onClick={() => login('ravi@opsdesk.dev', 'password123')}>Log in</button>
      <button onClick={logout}>Log out</button>
    </div>
  );
}

const renderWithAuth = () => {
  render(
    <AuthProvider>
      <ShowAuth />
    </AuthProvider>
  );
};

beforeEach(() => {
  localStorage.clear();
  vi.mocked(loginRequest).mockReset();
  vi.mocked(fetchCurrentUser).mockReset();
});

describe('AuthProvider', () => {
  it('starts logged out when no token is saved, without asking the server', () => {
    renderWithAuth();

    expect(screen.getByText('Logged out')).toBeInTheDocument();
    expect(fetchCurrentUser).not.toHaveBeenCalled();
  });

  it('restores the session from a saved token', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'saved-token');
    vi.mocked(fetchCurrentUser).mockResolvedValue({ name: 'Ravi' });

    renderWithAuth();

    expect(screen.getByText('Checking session...')).toBeInTheDocument();
    expect(await screen.findByText('Logged in as Ravi')).toBeInTheDocument();
  });

  it('forgets a saved token that the server rejects', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'expired-token');
    vi.mocked(fetchCurrentUser).mockRejectedValue(new Error('401'));

    renderWithAuth();

    expect(await screen.findByText('Logged out')).toBeInTheDocument();
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
  });

  it('saves the token on login and removes it on logout', async () => {
    vi.mocked(loginRequest).mockResolvedValue({ user: { name: 'Ravi' }, token: 'new-token' });
    renderWithAuth();

    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByText('Logged in as Ravi')).toBeInTheDocument();
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe('new-token');

    await userEvent.click(screen.getByRole('button', { name: 'Log out' }));

    expect(screen.getByText('Logged out')).toBeInTheDocument();
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
  });
});
