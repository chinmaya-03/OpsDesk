import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Pagination from '../../src/components/Pagination.jsx';

describe('Pagination', () => {
  it('shows which items are on screen', () => {
    render(<Pagination pagination={{ page: 2, limit: 10, total: 25, totalPages: 3 }} onPageChange={vi.fn()} />);

    expect(screen.getByText('Showing 11-20 of 25')).toBeInTheDocument();
    expect(screen.getByText('Page 2 of 3')).toBeInTheDocument();
  });

  it('asks for the next and previous page when the buttons are clicked', async () => {
    const onPageChange = vi.fn();
    render(<Pagination pagination={{ page: 2, limit: 10, total: 25, totalPages: 3 }} onPageChange={onPageChange} />);

    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await userEvent.click(screen.getByRole('button', { name: 'Previous' }));

    expect(onPageChange).toHaveBeenNthCalledWith(1, 3);
    expect(onPageChange).toHaveBeenNthCalledWith(2, 1);
  });

  it('disables Previous on the first page and Next on the last', () => {
    render(<Pagination pagination={{ page: 1, limit: 10, total: 5, totalPages: 1 }} onPageChange={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  });
});
