const express = require('express');
const { getDb } = require('../database');
const { requireAuth } = require('../middleware/auth');
const { sendSwapRequestEmail } = require('../services/email');

const router = express.Router();

// List swap requests (all or mine)
router.get('/', requireAuth, (req, res) => {
  const db = getDb();
  const { mine, status } = req.query;
  let query = `
    SELECT sr.*,
           u1.name as requester_name, u1.email as requester_email,
           u2.name as target_name, u2.email as target_email,
           s.date, s.start_time, s.end_time
    FROM swap_requests sr
    JOIN users u1 ON sr.requester_id = u1.id
    LEFT JOIN users u2 ON sr.target_user_id = u2.id
    JOIN schedules s ON sr.schedule_id = s.id
    WHERE 1=1
  `;
  const params = [];

  if (mine === 'true') {
    query += ' AND (sr.requester_id = ? OR sr.target_user_id = ?)';
    params.push(req.user.id, req.user.id);
  } else if (!req.user.is_admin) {
    query += ' AND (sr.requester_id = ? OR sr.target_user_id = ?)';
    params.push(req.user.id, req.user.id);
  }

  if (status) { query += ' AND sr.status = ?'; params.push(status); }
  query += ' ORDER BY sr.created_at DESC';

  res.json(db.prepare(query).all(...params));
});

// Create swap request
router.post('/', requireAuth, async (req, res) => {
  const { schedule_id, target_user_id, message } = req.body;
  if (!schedule_id) return res.status(400).json({ error: 'schedule_id obrigatorio' });

  const db = getDb();
  const schedule = db.prepare('SELECT * FROM schedules WHERE id = ?').get(schedule_id);
  if (!schedule) return res.status(404).json({ error: 'Agenda nao encontrada' });
  if (schedule.user_id !== req.user.id)
    return res.status(403).json({ error: 'Voce nao e responsavel por essa agenda' });

  // Check for duplicate pending request
  const existing = db.prepare(`SELECT id FROM swap_requests WHERE schedule_id = ? AND status = 'pending'`).get(schedule_id);
  if (existing) return res.status(409).json({ error: 'Ja existe uma solicitacao pendente para essa agenda' });

  const result = db.prepare(
    'INSERT INTO swap_requests (requester_id, schedule_id, target_user_id, message) VALUES (?, ?, ?, ?)'
  ).run(req.user.id, schedule_id, target_user_id || null, message || null);

  // Notify all users or specific target
  const allUsers = db.prepare('SELECT id, name, email FROM users WHERE is_active = 1 AND id != ?').all(req.user.id);
  const recipients = target_user_id
    ? allUsers.filter(u => u.id === target_user_id)
    : allUsers;

  for (const u of recipients) {
    db.prepare(`INSERT INTO notifications (user_id, type, message) VALUES (?, 'swap_request', ?)`).run(
      u.id,
      `${req.user.name} quer trocar o plantao de ${schedule.date} ${schedule.start_time}-${schedule.end_time}. Mensagem: ${message || 'Sem mensagem'}`
    );
  }

  // Send emails async (no await to not block response)
  sendSwapRequestEmail({
    requesterName: req.user.name,
    schedule,
    message,
    recipients,
  }).catch(err => console.error('Email error:', err));

  res.status(201).json({ id: result.lastInsertRowid });
});

// Accept / reject swap request
router.post('/:id/respond', requireAuth, (req, res) => {
  const { action } = req.body; // 'accept' | 'reject'
  if (!['accept', 'reject'].includes(action))
    return res.status(400).json({ error: 'action deve ser accept ou reject' });

  const db = getDb();
  const swap = db.prepare(`
    SELECT sr.*, s.date, s.start_time, s.end_time, s.user_id as schedule_owner_id
    FROM swap_requests sr JOIN schedules s ON sr.schedule_id = s.id
    WHERE sr.id = ? AND sr.status = 'pending'
  `).get(req.params.id);

  if (!swap) return res.status(404).json({ error: 'Solicitacao nao encontrada ou ja respondida' });

  // Only target user (if specified) or any collaborator can accept
  if (swap.target_user_id && swap.target_user_id !== req.user.id && !req.user.is_admin)
    return res.status(403).json({ error: 'Sem permissao para responder essa solicitacao' });

  if (action === 'accept') {
    // Transfer schedule to responding user
    db.prepare('UPDATE schedules SET user_id = ? WHERE id = ?').run(req.user.id, swap.schedule_id);

    // Reset checkin
    db.prepare('UPDATE checkins SET is_active = 0, checked_in_at = NULL, checked_out_at = NULL WHERE schedule_id = ?').run(swap.schedule_id);

    db.prepare(`UPDATE swap_requests SET status = 'accepted', target_user_id = ?, responded_at = CURRENT_TIMESTAMP WHERE id = ?`).run(req.user.id, swap.id);

    // Notify requester
    db.prepare(`INSERT INTO notifications (user_id, type, message) VALUES (?, 'swap_accepted', ?)`).run(
      swap.requester_id,
      `${req.user.name} aceitou trocar o plantao de ${swap.date} ${swap.start_time}-${swap.end_time}`
    );
  } else {
    db.prepare(`UPDATE swap_requests SET status = 'rejected', target_user_id = ?, responded_at = CURRENT_TIMESTAMP WHERE id = ?`).run(req.user.id, swap.id);

    db.prepare(`INSERT INTO notifications (user_id, type, message) VALUES (?, 'swap_rejected', ?)`).run(
      swap.requester_id,
      `${req.user.name} recusou trocar o plantao de ${swap.date} ${swap.start_time}-${swap.end_time}`
    );
  }

  res.json({ ok: true, action });
});

// Cancel swap request (requester only)
router.delete('/:id', requireAuth, (req, res) => {
  const db = getDb();
  const swap = db.prepare(`SELECT * FROM swap_requests WHERE id = ? AND status = 'pending'`).get(req.params.id);
  if (!swap) return res.status(404).json({ error: 'Solicitacao nao encontrada' });
  if (swap.requester_id !== req.user.id && !req.user.is_admin)
    return res.status(403).json({ error: 'Sem permissao' });

  db.prepare(`UPDATE swap_requests SET status = 'cancelled' WHERE id = ?`).run(req.params.id);
  res.json({ ok: true });
});

module.exports = router;
