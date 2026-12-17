import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import Customer from '../models/Customer.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

export function signToken(payload) {
  return jwt.sign(payload, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
}

function extractToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();
  if (req.cookies?.token) return req.cookies.token;
  return null;
}

function decode(req) {
  const token = extractToken(req);
  if (!token) return null;
  try {
    return jwt.verify(token, env.jwtSecret);
  } catch {
    throw ApiError.unauthorized('Invalid or expired session token.');
  }
}

export const protectAdmin = asyncHandler(async (req, _res, next) => {
  const payload = decode(req);
  if (!payload) throw ApiError.unauthorized('Admin authentication required.');
  if (payload.role !== 'admin') throw ApiError.forbidden('Admin access only.');
  req.admin = { role: 'admin' };
  next();
});

export const protectCustomer = asyncHandler(async (req, _res, next) => {
  const payload = decode(req);
  if (!payload) throw ApiError.unauthorized('Customer authentication required.');
  if (payload.role !== 'customer') throw ApiError.forbidden('Customer access only.');

  const customer = await Customer.findById(payload.sub);
  if (!customer) throw ApiError.unauthorized('Customer account no longer exists.');

  req.customer = customer;
  next();
});

export const protectAny = asyncHandler(async (req, _res, next) => {
  const payload = decode(req);
  if (!payload) throw ApiError.unauthorized('Authentication required.');

  if (payload.role === 'admin') {
    req.admin = { role: 'admin' };
  } else if (payload.role === 'customer') {
    const customer = await Customer.findById(payload.sub);
    if (!customer) throw ApiError.unauthorized('Customer account no longer exists.');
    req.customer = customer;
  } else {
    throw ApiError.forbidden('Unknown role.');
  }

  next();
});

/** Attaches req.customer when a valid customer token exists, never throws. */
export const optionalCustomer = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req);
  if (!token) return next();

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    if (payload.role === 'customer') {
      req.customer = await Customer.findById(payload.sub);
    }
    if (payload.role === 'admin') {
      req.admin = { role: 'admin' };
    }
  } catch {
    /* ignore invalid optional tokens */
  }
  next();
});
