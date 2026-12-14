import mongoose from 'mongoose';
import { afterEach, describe, expect, it, vi } from 'vitest';
import env from '../../src/config/env.js';
import { errorHandler } from '../../src/middlewares/errorHandler.js';
import User from '../../src/models/user.model.js';
import AppError from '../../src/utils/AppError.js';

// A fake Express `res`. It remembers the status and body the handler sends,
// so the test can check them. vi.fn() creates a function that records its calls.
const createFakeResponse = () => {
  const res = {};
  res.status = vi.fn(() => res); // returns res so res.status(400).json(...) works
  res.json = vi.fn(() => res);
  return res;
};

// Runs the error handler and returns what it sent: { statusCode, body }.
const handle = (error) => {
  const res = createFakeResponse();
  errorHandler(error, {}, res, () => {});
  return {
    statusCode: res.status.mock.calls[0][0],
    body: res.json.mock.calls[0][0],
  };
};

describe('errorHandler', () => {
  const originalNodeEnv = env.nodeEnv;

  afterEach(() => {
    env.nodeEnv = originalNodeEnv; // undo any change a test made
    vi.restoreAllMocks();
  });

  it('uses the status code and message of an AppError', () => {
    const { statusCode, body } = handle(new AppError('Incident not found', 404));

    expect(statusCode).toBe(404);
    expect(body.success).toBe(false);
    expect(body.message).toBe('Incident not found');
  });

  it('turns a Mongoose validation error into 400 with one detail per field', async () => {
    // An empty user breaks several rules at once. validate() fails with that error, no database needed.
    let validationError;
    try {
      await new User({}).validate();
    } catch (error) {
      validationError = error;
    }

    const { statusCode, body } = handle(validationError);

    expect(statusCode).toBe(400);
    expect(body.message).toBe('Validation failed');
    expect(body.details).toEqual(expect.arrayContaining(['Name is required', 'Email is required']));
  });

  it('turns an invalid id (CastError) into 400', () => {
    const castError = new mongoose.Error.CastError('ObjectId', 'abc', '_id');

    const { statusCode, body } = handle(castError);

    expect(statusCode).toBe(400);
    expect(body.message).toBe('Invalid value for _id');
  });

  it('turns a duplicate key error (code 11000) into 409 naming the field', () => {
    const duplicateError = { code: 11000, keyValue: { email: 'ravi@opsdesk.dev' }, message: 'E11000 duplicate key' };

    const { statusCode, body } = handle(duplicateError);

    expect(statusCode).toBe(409);
    expect(body.message).toBe('This email is already in use');
  });

  it('treats unknown errors as 500', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {}); // keep the test output clean

    const { statusCode, body } = handle(new Error('Something exploded'));

    expect(statusCode).toBe(500);
    expect(body.message).toBe('Something exploded');
  });

  it('hides the real message and the stack trace of 500 errors in production', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    env.nodeEnv = 'production';

    const { statusCode, body } = handle(new Error('Database password is wrong'));

    expect(statusCode).toBe(500);
    expect(body.message).toBe('Internal server error');
    expect(body.stack).toBeUndefined();
  });

  it('still shows the real message of 4xx errors in production', () => {
    env.nodeEnv = 'production';

    const { body } = handle(new AppError('Incident not found', 404));

    expect(body.message).toBe('Incident not found');
    expect(body.stack).toBeUndefined();
  });
});
