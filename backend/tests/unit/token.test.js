import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { describe, expect, it } from 'vitest';
import env from '../../src/config/env.js';
import { generateAccessToken, verifyAccessToken } from '../../src/utils/token.js';

const user = { _id: new mongoose.Types.ObjectId(), role: 'engineer' };

describe('access tokens (JWT)', () => {
  it('puts the user id and role in the token', () => {
    const token = generateAccessToken(user);

    const payload = verifyAccessToken(token);

    expect(payload.sub).toBe(user._id.toString());
    expect(payload.role).toBe('engineer');
  });

  it('never puts sensitive data such as a password in the token', () => {
    const token = generateAccessToken({ ...user, password: 'secret123', email: 'a@b.c' });

    // A JWT's payload is only encoded, not encrypted: anyone can read it.
    const payload = jwt.decode(token);

    expect(payload.password).toBeUndefined();
    expect(Object.keys(payload).sort()).toEqual(['exp', 'iat', 'role', 'sub']);
  });

  it('rejects a token whose contents were changed', () => {
    const token = generateAccessToken(user);
    const [header, , signature] = token.split('.');
    // Pretend an attacker changed their role to admin.
    const fakePayload = Buffer.from(JSON.stringify({ sub: user._id.toString(), role: 'admin' })).toString('base64url');
    const tamperedToken = `${header}.${fakePayload}.${signature}`;

    expect(() => verifyAccessToken(tamperedToken)).toThrow();
  });

  it('rejects a token signed with a different secret', () => {
    const forgedToken = jwt.sign({ sub: user._id.toString(), role: 'admin' }, 'some-other-secret');

    expect(() => verifyAccessToken(forgedToken)).toThrow();
  });

  it('rejects an expired token', () => {
    // Signed with the right secret, but it expired 10 seconds ago.
    const expiredToken = jwt.sign({ sub: user._id.toString(), role: 'user' }, env.jwtSecret, { expiresIn: -10 });

    expect(() => verifyAccessToken(expiredToken)).toThrow('jwt expired');
  });
});
