import { describe, expect, it } from 'vitest';
import {
  getAvailableStatusActions,
  canEditIncident,
  canAssignIncident,
  canCommentOnIncident,
} from '../../src/utils/incidentPermissions.js';

const admin = { _id: 'admin-1', role: 'admin' };
const engineer = { _id: 'engineer-1', role: 'engineer' };
const reporter = { _id: 'user-1', role: 'user' };
const stranger = { _id: 'user-2', role: 'user' };

// An incident as the API sends it: reportedBy and assignedTo are user objects, or null.
const makeIncident = (status, assignedTo = engineer) => {
  return { _id: 'incident-1', status, reportedBy: reporter, assignedTo };
};

// Just the button texts, which makes the expectations easy to read.
const buttonsFor = (incident, user) => {
  return getAvailableStatusActions(incident, user).map((action) => action.label);
};

describe('getAvailableStatusActions', () => {
  it('shows "Start work" to the assigned engineer only', () => {
    const incident = makeIncident('open');

    expect(buttonsFor(incident, engineer)).toEqual(['Start work']);
    expect(buttonsFor(incident, reporter)).toEqual([]);
  });

  it('shows nothing, even to an admin, while nobody is assigned', () => {
    const incident = makeIncident('open', null);

    expect(buttonsFor(incident, admin)).toEqual([]);
  });

  it('lets the engineer resolve, and the reporter close or reopen', () => {
    expect(buttonsFor(makeIncident('in_progress'), engineer)).toEqual(['Mark resolved']);
    expect(buttonsFor(makeIncident('resolved'), reporter)).toEqual(['Close incident', 'Reopen']);
    expect(buttonsFor(makeIncident('resolved'), engineer)).toEqual(['Reopen']);
  });

  it('shows every allowed step to an admin, and nothing to a stranger', () => {
    expect(buttonsFor(makeIncident('resolved'), admin)).toEqual(['Close incident', 'Reopen']);
    expect(buttonsFor(makeIncident('resolved'), stranger)).toEqual([]);
  });

  it('shows nothing for a closed incident', () => {
    expect(buttonsFor(makeIncident('closed'), admin)).toEqual([]);
  });
});

describe('edit, assign and comment rules', () => {
  it('the reporter can edit only while the incident is open', () => {
    expect(canEditIncident(makeIncident('open'), reporter)).toBe(true);
    expect(canEditIncident(makeIncident('in_progress'), reporter)).toBe(false);
    expect(canEditIncident(makeIncident('in_progress'), admin)).toBe(true);
  });

  it('only admins assign, and never on a closed incident', () => {
    expect(canAssignIncident(makeIncident('open'), admin)).toBe(true);
    expect(canAssignIncident(makeIncident('open'), engineer)).toBe(false);
    expect(canAssignIncident(makeIncident('closed'), admin)).toBe(false);
  });

  it('closed incidents take no more comments', () => {
    expect(canCommentOnIncident(makeIncident('resolved'))).toBe(true);
    expect(canCommentOnIncident(makeIncident('closed'))).toBe(false);
  });
});
