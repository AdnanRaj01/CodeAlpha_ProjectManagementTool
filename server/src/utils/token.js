import jwt from 'jsonwebtoken';
import { env, isProd } from '../config/env.js';

export const signToken = (id) => jwt.sign({ id }, env.jwtSecret, { expiresIn: env.jwtExpires });

const cookieOptions = {
  httpOnly: true,
  secure: isProd,
  // If the frontend and the API are on different domains in production, cross-site cookies need SameSite=None + Secure
  sameSite: isProd ? 'none' : 'lax',
};

export const setTokenCookie = (res, token) =>
  res.cookie('token', token, { ...cookieOptions, maxAge: 7 * 24 * 60 * 60 * 1000 });

export const clearTokenCookie = (res) => res.clearCookie('token', cookieOptions);


// Short-lived token only for the Socket.io handshake. It is NOT accepted by the REST API (see protect),
// so a leaked socket token cannot be used to call normal endpoints.
export const signSocketToken = (id) => jwt.sign({ id, purpose: 'socket' }, env.jwtSecret, { expiresIn: '1h' });