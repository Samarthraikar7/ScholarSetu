import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { matchedData } from 'express-validator';
import { getEnv } from '../config/env.js';
import { Admin, User } from '../models/index.js';
import { verifyPassword } from '../services/passwordVerification.js';
import HttpError from '../utils/HttpError.js';

const BCRYPT_ROUNDS = 12;

function createToken(principal, kind) {
  const env = getEnv();
  return jwt.sign(
    { kind, role: principal.role },
    env.jwtSecret,
    { subject: principal.id, expiresIn: env.jwtExpiresIn },
  );
}

function publicPrincipal(principal) {
  return principal.toJSON();
}

export async function register(req, res) {
  const { fullName, email, password, accountType } = matchedData(req, { locations: ['body'] });
  const safeName = fullName || email.split('@')[0];
  const user = await User.create({
    fullName: safeName,
    email,
    passwordHash: await bcrypt.hash(password, BCRYPT_ROUNDS),
    accountType: accountType || 'student',
  });
  res.status(201).json({ user: publicPrincipal(user) });
}

export async function login(req, res) {
  const { email, password } = matchedData(req, { locations: ['body'] });
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    throw new HttpError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect');
  }

  res.json({
    token: createToken(user, 'user'),
    role: user.role,
    user: publicPrincipal(user),
  });
}

export async function adminLogin(req, res) {
  const { email, password } = matchedData(req, { locations: ['body'] });
  const admin = await Admin.findOne({ email }).select('+passwordHash');
  if (!admin || !(await verifyPassword(password, admin.passwordHash))) {
    throw new HttpError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect');
  }

  res.json({
    token: createToken(admin, 'admin'),
    role: admin.role,
    user: publicPrincipal(admin),
  });
}

export function me(req, res) {
  const principal = req.auth.kind === 'admin' ? req.admin : req.user;
  res.json({ user: publicPrincipal(principal) });
}
