const express = require('express');
const { getDb } = require('../database');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// Check in (click ON)
router.post('/on', requireAuth, (req, res) => {
  const db = getDb();
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const timeStr = now.toTimeString().slice(0, 5);

  // Find current user's schedule
  const schedule = db.prepare(`
    SELECT s.* FROM schedules s
    WHERE s.user_id = ? AND s.date = ? AND s.start_time <= ? AND s.end_time >= ?
  `).get(req.user.id, todayStr, timeStr, timeStr);

  if (!schedule) {
    // Find upcoming schedule within 15 minutes
    const timePlus15 = addMinutes(timeStr, 15);
    const upcoming = db.prepare(`
      SELECT s.* FROM schedules s
      WHERE s.user_id = ? AND s.date = ? AND s.start_time >= ? AND s.start_time <= ?
    `).get(req.user.id, todayStr, timeStr, timePlus15);

    if (!upcoming) return res.status(404).json({ error: 'Nenhuma agenda ativa ou proxima encontrada para voce agora' });

    db.prepare('UPDATE checkins SET is_active = 1, checked_in_at = CURRENT_TIMESTAMP WHERE schedule_id = ?').run(upcoming.id);

    // Add notification
    db.prepare(`INSERT INTO notifications (user_id, type, message) VALUES (?, 'checkin', ?)`).run(
      req.user.id, `${req.user.name} entrou no suporte as ${timeStr}`
    );

    return res.json({ ok: true, schedule: upcoming, early: true });
  }

  db.prepare('UPDATE checkins SET is_active = 1, checked_in_at = CURRENT_TIMESTAMP WHERE schedule_id = ?').run(schedule.id);

  db.prepare(`INSERT INTO notifications (user_id, type, message) VALUES (?, 'checkin', ?)`).run(
    req.user.id, `${req.user.name} entrou no suporte as ${timeStr}`
  );

  res.json({ ok: true, schedule });
});

// Check out (click OFF)
router.post('/off', requireAuth, (req, res) => {
  const db = getDb();
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const timeStr = now.toTimeString().slice(0, 5);

  const schedule = db.prepare(`
    SELECT s.* FROM schedules s
    JOIN checkins c ON s.id = c.schedule_id
    WHERE s.user_id = ? AND s.date = ? AND c.is_active = 1
  `).get(req.user.id, todayStr);

  if (!schedule) return res.status(404).json({ error: 'Nenhum check-in ativo encontrado' });

  db.prepare('UPDATE checkins SET is_active = 0, checked_out_at = CURRENT_TIMESTAMP WHERE schedule_id = ?').run(schedule.id);

  db.prepare(`INSERT INTO notifications (user_id, type, message) VALUES (?, 'checkout', ?)`).run(
    req.user.id, `${req.user.name} saiu do suporte as ${timeStr}`
  );

  res.json({ ok: true });
});

// Get my current status
router.get('/status', requireAuth, (req, res) => {
  const db = getDb();
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const timeStr = now.toTimeString().slice(0, 5);

  const current = db.prepare(`
    SELECT s.*, u.name as user_name, c.is_active, c.checked_in_at, c.checked_out_at
    FROM schedules s
    JOIN users u ON s.user_id = u.id
    JOIN checkins c ON s.id = c.schedule_id
    WHERE s.user_id = ? AND s.date = ? AND s.start_time <= ? AND s.end_time >= ?
  `).get(req.user.id, todayStr, timeStr, timeStr);

  // Active on-duty person right now
  const onDuty = db.prepare(`
    SELECT u.name, u.email, c.checked_in_at, s.start_time, s.end_time
    FROM schedules s
    JOIN users u ON s.user_id = u.id
    JOIN checkins c ON s.id = c.schedule_id
    WHERE s.date = ? AND s.start_time <= ? AND s.end_time >= ? AND c.is_active = 1
    LIMIT 1
  `).get(todayStr, timeStr, timeStr);

  res.json({ my_schedule: current || null, on_duty: onDuty || null, current_time: timeStr });
});

// Check in for a specific schedule (admin or owner)
router.post('/schedule/:id/on', requireAuth, (req, res) => {
  const db = getDb();
  const schedule = db.prepare('SELECT * FROM schedules WHERE id = ?').get(req.params.id);
  if (!schedule) return res.status(404).json({ error: 'Agenda nao encontrada' });
  if (schedule.user_id !== req.user.id && !req.user.is_admin)
    return res.status(403).json({ error: 'Sem permissao' });

  db.prepare('UPDATE checkins SET is_active = 1, checked_in_at = CURRENT_TIMESTAMP WHERE schedule_id = ?').run(schedule.id);
  res.json({ ok: true });
});

// Force check in for any schedule (admin)
router.post('/schedule/:id/force', require('../middleware/auth').requireAdmin, (req, res) => {
  const db = getDb();
  db.prepare('UPDATE checkins SET is_active = 1, checked_in_at = CURRENT_TIMESTAMP WHERE schedule_id = ?').run(req.params.id);
  res.json({ ok: true });
});

function addMinutes(timeStr, minutes) {
  const [h, m] = timeStr.split(':').map(Number);
  const total = h * 60 + m + minutes;
  const nh = Math.floor(total / 60) % 24;
  const nm = total % 60;
  return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`;
}

module.exports = router;
