const express = require('express');
const { getDb } = require('../database');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Get schedules for a date range
router.get('/', requireAuth, (req, res) => {
  const { from, to, user_id } = req.query;
  const db = getDb();

  let query = `
    SELECT s.*, u.name as user_name, u.email as user_email,
           c.is_active as checkin_active, c.checked_in_at, c.checked_out_at
    FROM schedules s
    JOIN users u ON s.user_id = u.id
    LEFT JOIN checkins c ON s.id = c.schedule_id
    WHERE 1=1
  `;
  const params = [];

  if (from) { query += ' AND s.date >= ?'; params.push(from); }
  if (to)   { query += ' AND s.date <= ?'; params.push(to); }
  if (user_id) { query += ' AND s.user_id = ?'; params.push(user_id); }

  query += ' ORDER BY s.date ASC, s.start_time ASC';
  res.json(db.prepare(query).all(...params));
});

// Get today's current schedule
router.get('/today', requireAuth, (req, res) => {
  const db = getDb();
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const timeStr = now.toTimeString().slice(0, 5);

  const schedule = db.prepare(`
    SELECT s.*, u.name as user_name, u.email as user_email,
           c.is_active as checkin_active, c.checked_in_at, c.id as checkin_id
    FROM schedules s
    JOIN users u ON s.user_id = u.id
    LEFT JOIN checkins c ON s.id = c.schedule_id
    WHERE s.date = ? AND s.start_time <= ? AND s.end_time >= ?
    ORDER BY s.start_time ASC
    LIMIT 1
  `).get(todayStr, timeStr, timeStr);

  res.json(schedule || null);
});

// Get schedule by id
router.get('/:id', requireAuth, (req, res) => {
  const db = getDb();
  const schedule = db.prepare(`
    SELECT s.*, u.name as user_name, c.is_active as checkin_active, c.checked_in_at, c.checked_out_at
    FROM schedules s JOIN users u ON s.user_id = u.id
    LEFT JOIN checkins c ON s.id = c.schedule_id
    WHERE s.id = ?
  `).get(req.params.id);
  if (!schedule) return res.status(404).json({ error: 'Agenda nao encontrada' });
  res.json(schedule);
});

// Create schedule (admin only)
router.post('/', requireAdmin, (req, res) => {
  const { user_id, date, start_time, end_time } = req.body;
  if (!user_id || !date || !start_time || !end_time)
    return res.status(400).json({ error: 'Campos obrigatorios: user_id, date, start_time, end_time' });

  // Validate support hours
  if (start_time < '08:30' || end_time > '23:30')
    return res.status(400).json({ error: 'Horario deve ser entre 08:30 e 23:30' });

  const db = getDb();
  try {
    const result = db.prepare('INSERT INTO schedules (user_id, date, start_time, end_time) VALUES (?, ?, ?, ?)').run(
      user_id, date, start_time, end_time
    );
    // Create checkin record placeholder
    db.prepare('INSERT OR IGNORE INTO checkins (schedule_id) VALUES (?)').run(result.lastInsertRowid);
    res.status(201).json({ id: result.lastInsertRowid });
  } catch (e) {
    if (e.message.includes('UNIQUE')) return res.status(409).json({ error: 'Ja existe uma agenda para esse horario' });
    throw e;
  }
});

// Bulk create schedules (admin only)
router.post('/bulk', requireAdmin, (req, res) => {
  const { schedules } = req.body;
  if (!Array.isArray(schedules) || schedules.length === 0)
    return res.status(400).json({ error: 'Lista de agendas necessaria' });

  const db = getDb();
  const insert = db.prepare('INSERT OR IGNORE INTO schedules (user_id, date, start_time, end_time) VALUES (?, ?, ?, ?)');
  const insertCheckin = db.prepare('INSERT OR IGNORE INTO checkins (schedule_id) VALUES (?)');

  const results = db.transaction(() => {
    const ids = [];
    for (const s of schedules) {
      const r = insert.run(s.user_id, s.date, s.start_time, s.end_time);
      if (r.lastInsertRowid) {
        insertCheckin.run(r.lastInsertRowid);
        ids.push(r.lastInsertRowid);
      }
    }
    return ids;
  })();

  res.status(201).json({ created: results.length, ids: results });
});

// Update schedule (admin only)
router.put('/:id', requireAdmin, (req, res) => {
  const { user_id, date, start_time, end_time } = req.body;
  const db = getDb();
  db.prepare('UPDATE schedules SET user_id = COALESCE(?, user_id), date = COALESCE(?, date), start_time = COALESCE(?, start_time), end_time = COALESCE(?, end_time) WHERE id = ?')
    .run(user_id || null, date || null, start_time || null, end_time || null, req.params.id);
  res.json({ ok: true });
});

// Delete schedule (admin only)
router.delete('/:id', requireAdmin, (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM checkins WHERE schedule_id = ?').run(req.params.id);
  db.prepare('DELETE FROM schedules WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

module.exports = router;
