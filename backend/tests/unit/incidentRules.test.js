import mongoose from 'mongoose';
import { describe, expect, it } from 'vitest';
import {
  buildVisibilityFilter,
  canChangeStatus,
  canEditIncident,
  isTransitionAllowed,
} from '../../src/services/incidentRules.js';

// ---------- Test data ----------
// Real ObjectIds, because the rules compare ids with .equals() like the app does.
const reporter = { _id: new mongoose.Types.ObjectId(), role: 'user' };
const assignee = { _id: new mongoose.Types.ObjectId(), role: 'engineer' };
const otherEngineer = { _id: new mongoose.Types.ObjectId(), role: 'engineer' };
const otherUser = { _id: new mongoose.Types.ObjectId(), role: 'user' };
const admin = { _id: new mongoose.Types.ObjectId(), role: 'admin' };

// Builds an incident in the given status, reported by `reporter` and assigned to `assignee`.
// Pass overrides to change any field, e.g. makeIncident('open', { assignedTo: null }).
const makeIncident = (status, overrides = {}) => {
  return {
    status,
    reportedBy: reporter._id,
    assignedTo: assignee._id,
    ...overrides,
  };
};

describe('isTransitionAllowed: the incident lifecycle', () => {
  it('allows the normal path open -> in_progress -> resolved -> closed', () => {
    expect(isTransitionAllowed('open', 'in_progress')).toBe(true);
    expect(isTransitionAllowed('in_progress', 'resolved')).toBe(true);
    expect(isTransitionAllowed('resolved', 'closed')).toBe(true);
  });

  it('allows reopening a resolved incident', () => {
    expect(isTransitionAllowed('resolved', 'in_progress')).toBe(true);
  });

  it('does not allow skipping steps', () => {
    expect(isTransitionAllowed('open', 'resolved')).toBe(false);
    expect(isTransitionAllowed('open', 'closed')).toBe(false);
    expect(isTransitionAllowed('in_progress', 'closed')).toBe(false);
  });

  it('does not allow anything after closed', () => {
    expect(isTransitionAllowed('closed', 'open')).toBe(false);
    expect(isTransitionAllowed('closed', 'in_progress')).toBe(false);
  });
});

describe('buildVisibilityFilter: who sees which incidents', () => {
  it('lets admins see everything (empty filter)', () => {
    expect(buildVisibilityFilter(admin)).toEqual({});
  });

  it('shows engineers their assigned, unassigned and self-reported incidents', () => {
    expect(buildVisibilityFilter(assignee)).toEqual({
      $or: [{ assignedTo: assignee._id }, { assignedTo: null }, { reportedBy: assignee._id }],
    });
  });

  it('shows normal users only the incidents they reported', () => {
    expect(buildVisibilityFilter(reporter)).toEqual({ reportedBy: reporter._id });
  });
});

describe('canChangeStatus: who may change the status', () => {
  it('lets the assigned engineer start and resolve', () => {
    expect(canChangeStatus(makeIncident('open'), assignee, 'in_progress')).toBe(true);
    expect(canChangeStatus(makeIncident('in_progress'), assignee, 'resolved')).toBe(true);
  });

  it('does not let another engineer start or resolve', () => {
    expect(canChangeStatus(makeIncident('open'), otherEngineer, 'in_progress')).toBe(false);
    expect(canChangeStatus(makeIncident('in_progress'), otherEngineer, 'resolved')).toBe(false);
  });

  it('lets only the reporter close', () => {
    const resolved = makeIncident('resolved');
    expect(canChangeStatus(resolved, reporter, 'closed')).toBe(true);
    expect(canChangeStatus(resolved, assignee, 'closed')).toBe(false);
    expect(canChangeStatus(resolved, otherUser, 'closed')).toBe(false);
  });

  it('lets the reporter or the assignee reopen, but nobody else', () => {
    const resolved = makeIncident('resolved');
    expect(canChangeStatus(resolved, reporter, 'in_progress')).toBe(true);
    expect(canChangeStatus(resolved, assignee, 'in_progress')).toBe(true);
    expect(canChangeStatus(resolved, otherEngineer, 'in_progress')).toBe(false);
  });

  it('lets admins make any change', () => {
    expect(canChangeStatus(makeIncident('open'), admin, 'in_progress')).toBe(true);
    expect(canChangeStatus(makeIncident('resolved'), admin, 'closed')).toBe(true);
  });

  it('does not crash on monitoring incidents, which have no reporter', () => {
    const monitoringIncident = makeIncident('resolved', { reportedBy: null });
    // Nobody is the reporter, so only an admin can close it.
    expect(canChangeStatus(monitoringIncident, assignee, 'closed')).toBe(false);
    expect(canChangeStatus(monitoringIncident, admin, 'closed')).toBe(true);
  });

  it('does not crash on unassigned incidents', () => {
    const unassigned = makeIncident('open', { assignedTo: null });
    expect(canChangeStatus(unassigned, otherEngineer, 'in_progress')).toBe(false);
  });
});

describe('canEditIncident: who may edit title, description, priority, category', () => {
  it('lets the reporter edit while the incident is open', () => {
    expect(canEditIncident(makeIncident('open'), reporter)).toBe(true);
  });

  it('stops the reporter editing once work has started', () => {
    expect(canEditIncident(makeIncident('in_progress'), reporter)).toBe(false);
    expect(canEditIncident(makeIncident('resolved'), reporter)).toBe(false);
  });

  it('lets admins edit in any status', () => {
    expect(canEditIncident(makeIncident('closed'), admin)).toBe(true);
  });

  it('does not let other users or the assignee edit', () => {
    expect(canEditIncident(makeIncident('open'), otherUser)).toBe(false);
    expect(canEditIncident(makeIncident('open'), assignee)).toBe(false);
  });
});
