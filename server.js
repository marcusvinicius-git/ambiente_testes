require('dotenv').config();
const express = require('express');
const cookieParser = require('cookie-parser');
const path = require('path');
const { getDb } = require('./database');
const { startAlertCron, startEndShiftCron } = require('./services/alerts');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

// Initialize DB on startup
getDb();

// API Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/schedules', require('./routes/schedules'));
app.use('/api/checkins', require('./routes/checkins'));
app.use('/api/swaps', require('./routes/swaps'));
app.use('/api/notifications', require('./routes/notifications'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ ok: true, time: new Date().toISOString(), version: '1.0.0' });
});

// Serve SPA for all other routes
app.get('*', (req, res) => {
  if (!req.path.startsWith('/api')) {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
  }
});

// Start cron jobs
startAlertCron();
startEndShiftCron();

app.listen(PORT, () => {
  console.log(`\n=================================`);
  console.log(` VOA Suporte - Agenda de Plantoes`);
  console.log(`=================================`);
  console.log(` Servidor: http://localhost:${PORT}`);
  console.log(` Ambiente: ${process.env.NODE_ENV || 'development'}`);
  console.log(`=================================\n`);
});

module.exports = app;
