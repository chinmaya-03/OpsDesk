import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import AuthContext from '../../src/context/AuthContext.js';
import RegisterPage from '../../src/pages/RegisterPage.jsx';

const renderRegisterPage = (register) => {
  render(
    <AuthContext.Provider value={{ user: null, isCheckingSession: false, register }}>
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>
    </AuthContext.Provider>
  );
};

const fillForm = async ({ password, confirmPassword }) => {
  await userEvent.type(screen.getByLabelText('Full name'), 'New Person');
  await userEvent.type(screen.getByLabelText('Email'), 'new@opsdesk.dev');
  await userEvent.type(screen.getByLabelText(/^Password/), password);
  await userEvent.type(screen.getByLabelText('Confirm password'), confirmPassword);
  await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
};

describe('RegisterPage', () => {
  it('stops when the two passwords differ, without calling the server', async () => {
    const register = vi.fn();
    renderRegisterPage(register);

    await fillForm({ password: 'password123', confirmPassword: 'password124' });

    expect(screen.getByText('Passwords do not match.')).toBeInTheDocument();
    expect(register).not.toHaveBeenCalled();
  });

  it('sends name, email and password (not the confirmation) when they match', async () => {
    const register = vi.fn().mockResolvedValue();
    renderRegisterPage(register);

    await fillForm({ password: 'password123', confirmPassword: 'password123' });

    expect(register).toHaveBeenCalledWith({ name: 'New Person', email: 'new@opsdesk.dev', password: 'password123' });
  });

  it('shows every validation problem the server reports', async () => {
    const register = vi.fn().mockRejectedValue({
      response: { data: { message: 'Validation failed', details: ['Email is already in use'] } },
    });
    renderRegisterPage(register);

    await fillForm({ password: 'password123', confirmPassword: 'password123' });

    expect(await screen.findByText('Email is already in use')).toBeInTheDocument();
  });
});
