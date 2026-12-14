import { describe, expect, it } from 'vitest';
import { getErrorMessage } from '../../src/utils/getErrorMessage.js';
import { getReporterText, getAssigneeText } from '../../src/utils/incidentText.js';

describe('getErrorMessage', () => {
  it('shows the server message', () => {
    const error = { response: { data: { success: false, message: 'Incident not found' } } };

    expect(getErrorMessage(error)).toBe('Incident not found');
  });

  it('lists every validation problem instead of "Validation failed"', () => {
    const error = {
      response: { data: { message: 'Validation failed', details: ['Name is required', 'Email is required'] } },
    };

    expect(getErrorMessage(error)).toBe('Name is required. Email is required');
  });

  it('explains when the server cannot be reached', () => {
    const error = { request: {} };

    expect(getErrorMessage(error)).toBe('Cannot reach the server. Please try again.');
  });

  it('falls back to a general message', () => {
    expect(getErrorMessage(new Error('boom'))).toBe('Something went wrong. Please try again.');
  });
});

describe('incident text helpers', () => {
  it('names the reporter, or the failed service for monitoring incidents', () => {
    expect(getReporterText({ source: 'user', reportedBy: { name: 'Ravi' } })).toBe('Ravi');
    expect(getReporterText({ source: 'monitoring', service: { name: 'Payroll API' } })).toBe(
      'Monitoring: Payroll API'
    );
    expect(getReporterText({ source: 'monitoring', service: null })).toBe('Monitoring');
  });

  it('says "Unassigned" when nobody is assigned', () => {
    expect(getAssigneeText({ assignedTo: null })).toBe('Unassigned');
    expect(getAssigneeText({ assignedTo: { name: 'Asha' } })).toBe('Asha');
  });
});
