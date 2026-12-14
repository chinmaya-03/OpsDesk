import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkServiceHealth } from '../../src/services/healthCheck.service.js';

// A stand-in for a Service document. save() just returns the object,
// so we can check what the health check wrote onto it without a database.
const makeService = () => {
  const service = { name: 'Payroll API', url: 'http://payroll.test/health', status: 'unknown' };
  service.save = vi.fn(async () => service);
  return service;
};

// Replaces the global fetch() for one test, so no real network request is made.
const fakeFetch = (implementation) => {
  vi.stubGlobal('fetch', vi.fn(implementation));
};

describe('checkServiceHealth', () => {
  afterEach(() => {
    vi.unstubAllGlobals(); // put the real fetch back
  });

  it('marks the service "up" when it answers with 2xx', async () => {
    fakeFetch(async () => new Response('ok', { status: 200 }));
    const service = makeService();

    await checkServiceHealth(service);

    expect(service.status).toBe('up');
    expect(service.lastError).toBeNull();
    expect(service.lastResponseTimeMs).toBeTypeOf('number');
    expect(service.lastCheckedAt).toBeInstanceOf(Date);
    expect(service.save).toHaveBeenCalledOnce();
  });

  it('marks the service "down" with the status code when it answers with an error', async () => {
    fakeFetch(async () => new Response('broken', { status: 503 }));
    const service = makeService();

    await checkServiceHealth(service);

    expect(service.status).toBe('down');
    expect(service.lastError).toBe('Responded with HTTP 503');
  });

  it('explains a refused connection', async () => {
    fakeFetch(async () => {
      // This is the shape of error Node's fetch throws when nothing is listening.
      throw new TypeError('fetch failed', { cause: { code: 'ECONNREFUSED' } });
    });
    const service = makeService();

    await checkServiceHealth(service);

    expect(service.status).toBe('down');
    expect(service.lastError).toBe('Could not connect (ECONNREFUSED)');
    expect(service.lastResponseTimeMs).toBeNull();
  });

  it('explains a timeout', async () => {
    fakeFetch(async () => {
      throw new DOMException('The operation timed out.', 'TimeoutError');
    });
    const service = makeService();

    await checkServiceHealth(service);

    expect(service.status).toBe('down');
    expect(service.lastError).toBe('No response within 5 seconds');
  });
});
