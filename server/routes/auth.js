const express = require('express');
const crypto = require('crypto');
const { promisify } = require('util');
const pool = require('../db');
const scrypt = promisify(crypto.scrypt);
const authRoutes = express.Router();
const attempts = new Map();

function limitAuth(req, res, next) {
  const now = Date.now();
  if (attempts.size > 10_000) {
    for (const [address, item] of attempts) if (item.until <= now) attempts.delete(address);
    if (attempts.size > 10_000) return res.status(503).json({ error: 'Authentication temporarily unavailable' });
  }
  const key = req.ip;
  const entry = attempts.get(key);
  const active = entry && entry.until > now ? entry : { count: 0, until: now + 15 * 60_000 };
  active.count++;
  attempts.set(key, active);
  if (active.count > 10) return res.status(429).json({ error: 'Too many attempts. Try again later.' });
  next();
}

function enforceOrigin(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.get('origin');
  const allowed = process.env.APP_ORIGIN || 'http://localhost:5173';
  if (origin && origin !== allowed) return res.status(403).json({ error: 'Origin denied' });
  next();
}

function tokenFromCookie(req) {
  const value = req.headers.cookie?.split(';').map(p => p.trim()).find(p => p.startsWith('nestmate_session='));
  const token = value?.slice('nestmate_session='.length);
  return /^[a-f0-9]{64}$/.test(token || '') ? token : null;
}

async function optionalUser(req, res, next) {
  const token = tokenFromCookie(req);
  if (!token) return next();
  try {
    const hash = crypto.createHash('sha256').update(token).digest('hex');
    const result = await pool.query(
      `SELECT users.id, users.email, users.name FROM sessions
       JOIN users ON users.id = sessions.user_id
       WHERE sessions.token_hash = $1 AND sessions.expires_at > now()`, [hash]);
    req.user = result.rows[0] || null;
    next();
  } catch (error) { next(error); }
}

function requireUser(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Sign in required' });
  next();
}

async function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = await scrypt(password, salt, 64);
  return `${salt}:${hash.toString('hex')}`;
}

async function checkPassword(password, stored) {
  const [salt, expected] = stored.split(':');
  const actual = await scrypt(password, salt, 64);
  return crypto.timingSafeEqual(actual, Buffer.from(expected, 'hex'));
}

async function issueSession(user, res) {
  const token = crypto.randomBytes(32).toString('hex');
  const hash = crypto.createHash('sha256').update(token).digest('hex');
  await pool.query(`INSERT INTO sessions (token_hash, user_id, expires_at)
    VALUES ($1, $2, now() + interval '7 days')`, [hash, user.id]);
  res.cookie('nestmate_session', token, {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60_000, path: '/api',
  });
}

authRoutes.post('/register', limitAuth, async (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : null;
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : null;
  const password = req.body?.password;
  if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
      typeof name !== 'string' || name.length < 1 || name.length > 100 ||
      typeof password !== 'string' || password.length < 12 || password.length > 200) {
    return res.status(400).json({ error: 'Use a valid email, name, and password of at least 12 characters' });
  }
  try {
    const result = await pool.query(
      `INSERT INTO users (email, name, password_hash) VALUES ($1, $2, $3)
       RETURNING id, email, name`, [email, name, await hashPassword(password)]);
    await issueSession(result.rows[0], res);
    res.status(201).json({ user: result.rows[0] });
  } catch (error) {
    if (error.code === '23505') return res.status(409).json({ error: 'Email already registered' });
    console.error(error); res.status(500).json({ error: 'Registration failed' });
  }
});

authRoutes.post('/login', limitAuth, async (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : null;
  const password = req.body?.password;
  if (typeof email !== 'string' || typeof password !== 'string' || email.length > 254 || password.length > 200) {
    return res.status(400).json({ error: 'Invalid credentials' });
  }
  try {
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (!result.rows[0] || !(await checkPassword(password, result.rows[0].password_hash))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    const { id, name } = result.rows[0];
    await issueSession({ id }, res);
    res.json({ user: { id, email, name } });
  } catch (error) { console.error(error); res.status(500).json({ error: 'Login failed' }); }
});

authRoutes.get('/me', (req, res) => res.json({ user: req.user || null }));
authRoutes.post('/logout', requireUser, async (req, res) => {
  const token = tokenFromCookie(req);
  await pool.query('DELETE FROM sessions WHERE token_hash = $1', [crypto.createHash('sha256').update(token).digest('hex')]);
  res.clearCookie('nestmate_session', { path: '/api' });
  res.status(204).end();
});

module.exports = { authRoutes, optionalUser, requireUser, enforceOrigin };
