import { describe, expect, it, vi } from 'vitest';
import { authorize } from '../../src/middlewares/authorize.js';

// authorize() either calls next() (allowed) or THROWS an error (blocked).
// Express 5 catches that error and sends it to our errorHandler.
const runAs = (role, allowedRoles) => {
  const next = vi.fn();
  const req = { user: { role } };

  authorize(...allowedRoles)(req, {}, next);

  return next;
};

describe('authorize', () => {
  it('lets an allowed role through', () => {
    const next = runAs('admin', ['admin']);

    expect(next).toHaveBeenCalledOnce();
  });

  it('accepts any of several allowed roles', () => {
    const next = runAs('engineer', ['admin', 'engineer']);

    expect(next).toHaveBeenCalledOnce();
  });

  it('blocks other roles with a 403 error', () => {
    expect(() => runAs('user', ['admin'])).toThrow(
      expect.objectContaining({ statusCode: 403, message: 'You do not have permission to perform this action' })
    );
  });

  it('blocks a request with no user at all (authenticate did not run)', () => {
    const next = vi.fn();

    expect(() => authorize('admin')({}, {}, next)).toThrow(expect.objectContaining({ statusCode: 403 }));
    expect(next).not.toHaveBeenCalled();
  });
});
