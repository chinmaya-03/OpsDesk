import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import AuthContext from '../../src/context/AuthContext.js';
import LoginPage from '../../src/pages/LoginPage.jsx';
import ProtectedRoute from '../../src/components/ProtectedRoute.jsx';

// Instead of the real AuthProvider (which calls the server), we hand the page a fake auth value.
// MemoryRouter is a router that lives in memory, so we can start on any URL we like.
const renderApp = ({ auth, startAt }) => {
  render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter initialEntries={[startAt]}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/incidents" element={<h1>Incidents page</h1>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );
};

const loggedOut = (login = vi.fn()) => {
  return { user: null, isCheckingSession: false, login };
};

describe('ProtectedRoute + LoginPage', () => {
  it('sends a logged-out visitor to the login page', () => {
    renderApp({ auth: loggedOut(), startAt: '/incidents' });

    expect(screen.getByRole('heading', { name: 'Log in to OpsDesk' })).toBeInTheDocument();
  });

  it('logs in with what was typed and goes back to the page the visitor wanted', async () => {
    // A tiny fake "server": login succeeds and the user appears, like the real AuthProvider does.
    const auth = loggedOut();
    auth.login = vi.fn(async () => {
      auth.user = { name: 'Ravi', role: 'user' };
    });
    renderApp({ auth, startAt: '/incidents' });

    await userEvent.type(screen.getByLabelText('Email'), 'ravi@opsdesk.dev');
    await userEvent.type(screen.getByLabelText('Password'), 'password123');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(auth.login).toHaveBeenCalledWith('ravi@opsdesk.dev', 'password123');
    expect(await screen.findByRole('heading', { name: 'Incidents page' })).toBeInTheDocument();
  });

  it('shows the error and stays on the page when login fails', async () => {
    const login = vi.fn().mockRejectedValue({ response: { data: { message: 'Invalid email or password' } } });
    renderApp({ auth: loggedOut(login), startAt: '/login' });

    await userEvent.type(screen.getByLabelText('Email'), 'ravi@opsdesk.dev');
    await userEvent.type(screen.getByLabelText('Password'), 'wrong-password');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByText('Invalid email or password')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Log in' })).toBeEnabled();
  });

  it('shows "Loading..." while the saved session is being checked', () => {
    renderApp({ auth: { user: null, isCheckingSession: true, login: vi.fn() }, startAt: '/incidents' });

    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });
});
