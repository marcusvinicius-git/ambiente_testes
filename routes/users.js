const express = require('express');
const bcrypt = require('bcrypt');
const { getDb } = require('../database');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// List all users (admin only)
router.get('/', requireAdmin, (req, res) => {
  const db = getDb();
  const users = db.prepare('SELECT id, name, email, is_admin, is_active, created_at FROM users ORDER BY name').all();
  res.json(users);
});

// Get single user
router.get('/:id', requireAuth, (req, res) => {
  const db = getDb();
  const user = db.prepare('SELECT id, name, email, is_admin, is_active FROM users WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'Usuario nao encontrado' });
  res.json(user);
});

// Create user (admin only)
router.post('/', requireAdmin, async (req, res) => {
  const { name, email, password, is_admin } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'Campos obrigatorios: name, email, password' });

  const db = getDb();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase().trim());
  if (existing) return res.status(409).json({ error: 'Email ja cadastrado' });

  const hashed = await bcrypt.hash(password, 10);
  const result = db.prepare('INSERT INTO users (name, email, password, is_admin) VALUES (?, ?, ?, ?)').run(
    name.trim(), email.toLowerCase().trim(), hashed, is_admin ? 1 : 0
  );
  res.status(201).json({ id: result.lastInsertRowid, name, email, is_admin: is_admin ? 1 : 0 });
});

// Update user (admin only)
router.put('/:id', requireAdmin, async (req, res) => {
  const { name, email, password, is_admin, is_active } = req.body;
  const db = getDb();
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'Usuario nao encontrado' });

  const updates = {};
  if (name) updates.name = name.trim();
  if (email) updates.email = email.toLowerCase().trim();
  if (is_admin !== undefined) updates.is_admin = is_admin ? 1 : 0;
  if (is_active !== undefined) updates.is_active = is_active ? 1 : 0;
  if (password) updates.password = await bcrypt.hash(password, 10);

  const fields = Object.keys(updates).map(k => `${k} = ?`).join(', ');
  const values = Object.values(updates);
  if (fields) db.prepare(`UPDATE users SET ${fields} WHERE id = ?`).run(...values, req.params.id);

  res.json({ ok: true });
});

// Delete user (admin only)
router.delete('/:id', requireAdmin, (req, res) => {
  const db = getDb();
  db.prepare('UPDATE users SET is_active = 0 WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

module.exports = router;
