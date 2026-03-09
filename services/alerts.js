const cron = require('node-cron');
const { getDb } = require('../database');
const { sendMissingCheckinAlert } = require('./email');

// Check every 15 minutes during support hours if on-duty person has checked in
function startAlertCron() {
  // Every 15 minutes between 08:30 and 23:30
  cron.schedule('*/15 8-23 * * *', async () => {
    const now = new Date();
    const timeStr = now.toTimeString().slice(0, 5);

    // Only run during support hours
    if (timeStr < '08:30' || timeStr > '23:30') return;

    const db = getDb();
    const todayStr = now.toISOString().slice(0, 10);

    // Find all schedules active right now that have no check-in
    const missing = db.prepare(`
      SELECT s.*, u.name as user_name, u.email as user_email,
             c.is_active, c.checked_in_at
      FROM schedules s
      JOIN users u ON s.user_id = u.id
      LEFT JOIN checkins c ON s.id = c.schedule_id
      WHERE s.date = ?
        AND s.start_time <= ?
        AND s.end_time >= ?
        AND (c.is_active = 0 OR c.is_active IS NULL)
        AND (c.checked_in_at IS NULL)
    `).all(todayStr, timeStr, timeStr);

    for (const schedule of missing) {
      // Check if we already sent alert recently (within last 30 min)
      const recentAlert = db.prepare(`
        SELECT id FROM alert_log
        WHERE schedule_id = ? AND alert_type = 'missing_checkin'
          AND sent_at > datetime('now', '-30 minutes')
      `).get(schedule.id);

      if (recentAlert) continue;

      console.log(`[ALERTA] ${schedule.user_name} nao fez check-in no plantao ${schedule.date} ${schedule.start_time}-${schedule.end_time}`);

      // Log alert
      db.prepare("INSERT INTO alert_log (schedule_id, alert_type) VALUES (?, 'missing_checkin')").run(schedule.id);

      // Send email
      await sendMissingCheckinAlert({ schedule, userName: schedule.user_name })
        .catch(err => console.error('[ALERTA] Erro ao enviar email:', err));

      // Add notification for admins
      const admins = db.prepare('SELECT id FROM users WHERE is_admin = 1').all();
      for (const admin of admins) {
        db.prepare(`INSERT INTO notifications (user_id, type, message) VALUES (?, 'missing_checkin', ?)`).run(
          admin.id,
          `ALERTA: ${schedule.user_name} nao fez check-in no plantao de ${schedule.date} ${schedule.start_time}-${schedule.end_time}`
        );
      }
    }
  });

  console.log('[CRON] Monitoramento de check-in iniciado (a cada 15 minutos)');
}

// Check for end-of-shift without checkout
function startEndShiftCron() {
  cron.schedule('0 * * * *', async () => {
    const now = new Date();
    const timeStr = now.toTimeString().slice(0, 5);
    const db = getDb();
    const todayStr = now.toISOString().slice(0, 10);

    // Find schedules that ended in the last hour with active checkin (forgot to check out)
    const hourAgoStr = subtractMinutes(timeStr, 60);
    const forgotCheckout = db.prepare(`
      SELECT s.*, u.name as user_name
      FROM schedules s
      JOIN users u ON s.user_id = u.id
      JOIN checkins c ON s.id = c.schedule_id
      WHERE s.date = ? AND s.end_time <= ? AND s.end_time >= ? AND c.is_active = 1
    `).all(todayStr, timeStr, hourAgoStr);

    for (const s of forgotCheckout) {
      // Auto checkout
      db.prepare('UPDATE checkins SET is_active = 0, checked_out_at = CURRENT_TIMESTAMP WHERE schedule_id = ?').run(s.id);
      console.log(`[AUTO-CHECKOUT] ${s.user_name} - plantao ${s.date} ${s.end_time}`);
    }
  });
}

function subtractMinutes(timeStr, minutes) {
  const [h, m] = timeStr.split(':').map(Number);
  let total = h * 60 + m - minutes;
  if (total < 0) total += 24 * 60;
  const nh = Math.floor(total / 60);
  const nm = total % 60;
  return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`;
}

module.exports = { startAlertCron, startEndShiftCron };
