import { useEffect, useState } from 'react';
import { fetchUsers } from '../api/users.js';
import ErrorAlert from '../components/ErrorAlert.jsx';
import UserRow from '../components/users/UserRow.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { getErrorMessage } from '../utils/getErrorMessage.js';
import { usePageTitle } from '../hooks/usePageTitle.js';

const ROLE_FILTERS = [
  { value: '', label: 'All roles' },
  { value: 'user', label: 'Users' },
  { value: 'engineer', label: 'Engineers' },
  { value: 'admin', label: 'Admins' },
];

// Admin only (see AdminRoute in App.jsx).
function UsersPage() {
  usePageTitle('Users');

  const { user: currentUser } = useAuth();

  const [roleFilter, setRoleFilter] = useState('');
  const [result, setResult] = useState({ loadedFor: null, users: [], errorMessage: '' });

  useEffect(() => {
    let isCancelled = false;

    // An empty filter means "all roles", so we don't send the parameter at all.
    const params = {};
    if (roleFilter !== '') {
      params.role = roleFilter;
    }

    fetchUsers(params)
      .then((users) => {
        if (isCancelled) {
          return;
        }
        setResult({ loadedFor: roleFilter, users, errorMessage: '' });
      })
      .catch((error) => {
        if (isCancelled) {
          return;
        }
        setResult({ loadedFor: roleFilter, users: [], errorMessage: getErrorMessage(error) });
      });

    return () => {
      isCancelled = true;
    };
  }, [roleFilter]);

  const isLoading = result.loadedFor !== roleFilter;

  const handleUserChanged = (changedUser) => {
    setResult((currentResult) => {
      const updatedUsers = currentResult.users.map((user) => {
        if (user._id === changedUser._id) {
          return changedUser;
        }
        return user;
      });
      return { ...currentResult, users: updatedUsers };
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Users</h1>
        <select
          aria-label="Filter by role"
          value={roleFilter}
          onChange={(event) => setRoleFilter(event.target.value)}
          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm"
        >
          {ROLE_FILTERS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <ErrorAlert message={result.errorMessage} />

      {isLoading && result.users.length === 0 && <p className="text-slate-500">Loading users...</p>}

      {result.users.length > 0 && (
        <div className={`overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm ${isLoading ? 'opacity-50' : ''}`}>
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-medium uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {result.users.map((user) => (
                <UserRow
                  key={user._id}
                  user={user}
                  isCurrentUser={user._id === currentUser._id}
                  onChanged={handleUserChanged}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default UsersPage;
