const express = require('express');
const pool = require('../db');
const { requireUser } = require('./auth');
const router = express.Router();
const streams = new Map();

router.use(requireUser);

router.get('/users', async (req, res) => {
  try {
    const result = await pool.query('SELECT id, name FROM users WHERE id <> $1 ORDER BY name LIMIT 100', [req.user.id]);
    res.json(result.rows);
  } catch (error) { console.error(error); res.status(500).json({ error: 'Could not load users' }); }
});

router.get('/thread/:userId', async (req, res) => {
  const other = Number(req.params.userId);
  if (!Number.isSafeInteger(other) || other < 1) return res.status(400).json({ error: 'Invalid user' });
  try {
    const result = await pool.query(
      `SELECT id, sender_id, recipient_id, body, created_at FROM messages
       WHERE (sender_id = $1 AND recipient_id = $2) OR (sender_id = $2 AND recipient_id = $1)
       ORDER BY id DESC LIMIT 100`, [req.user.id, other]);
    res.json(result.rows.reverse());
  } catch (error) { console.error(error); res.status(500).json({ error: 'Could not load messages' }); }
});

router.post('/', async (req, res) => {
  const recipient = Number(req.body?.recipientId);
  const body = typeof req.body?.body === 'string' ? req.body.body.trim() : null;
  if (!Number.isSafeInteger(recipient) || recipient < 1 || recipient === Number(req.user.id) ||
      typeof body !== 'string' || body.length < 1 || body.length > 2000) {
    return res.status(400).json({ error: 'Invalid message' });
  }
  try {
    const result = await pool.query(
      `INSERT INTO messages (sender_id, recipient_id, body) VALUES ($1, $2, $3)
       RETURNING id, sender_id, recipient_id, body, created_at`, [req.user.id, recipient, body]);
    const message = result.rows[0];
    for (const userId of [String(req.user.id), String(recipient)]) {
      for (const client of streams.get(userId) || []) client.write(`data: ${JSON.stringify(message)}\n\n`);
    }
    res.status(201).json(message);
  } catch (error) {
    if (error.code === '23503') return res.status(404).json({ error: 'Recipient not found' });
    console.error(error); res.status(500).json({ error: 'Could not send message' });
  }
});

router.get('/stream', (req, res) => {
  const userId = String(req.user.id);
  if ((streams.get(userId)?.size || 0) >= 5) return res.status(429).json({ error: 'Too many live connections' });
  res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
  res.flushHeaders();
  res.write(': connected\n\n');
  if (!streams.has(userId)) streams.set(userId, new Set());
  streams.get(userId).add(res);
  const ping = setInterval(() => res.write(': ping\n\n'), 25_000);
  const reconnect = setTimeout(() => res.end(), 60 * 60_000);
  req.on('close', () => {
    clearInterval(ping);
    clearTimeout(reconnect);
    streams.get(userId)?.delete(res);
    if (streams.get(userId)?.size === 0) streams.delete(userId);
  });
});

module.exports = router;
