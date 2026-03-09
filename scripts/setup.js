const bcrypt = require('bcrypt');
const { getDb } = require('../database');

async function setup() {
  const db = getDb();

  // Create admin users
  const admins = [
    { name: 'Admin', email: process.env.ADMIN_EMAIL || 'admin@voa.delivery', password: 'admin123', is_admin: 1 },
    { name: 'Leonardo', email: process.env.LEONARDO_EMAIL || 'leonardo@voa.delivery', password: 'leo123', is_admin: 1 },
  ];

  for (const admin of admins) {
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(admin.email);
    if (!existing) {
      const hashed = await bcrypt.hash(admin.password, 10);
      db.prepare('INSERT INTO users (name, email, password, is_admin) VALUES (?, ?, ?, ?)').run(
        admin.name, admin.email, hashed, admin.is_admin
      );
      console.log(`Criado: ${admin.name} (${admin.email}) - senha: ${admin.password}`);
    }
  }

  // Create sample collaborators
  const collaborators = [
    { name: 'Ana Silva', email: 'ana@voa.delivery', password: 'ana123' },
    { name: 'Carlos Santos', email: 'carlos@voa.delivery', password: 'carlos123' },
    { name: 'Mariana Lima', email: 'mariana@voa.delivery', password: 'mariana123' },
  ];

  for (const collab of collaborators) {
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(collab.email);
    if (!existing) {
      const hashed = await bcrypt.hash(collab.password, 10);
      db.prepare('INSERT INTO users (name, email, password, is_admin) VALUES (?, ?, ?, 0)').run(
        collab.name, collab.email, hashed
      );
      console.log(`Criado: ${collab.name} (${collab.email}) - senha: ${collab.password}`);
    }
  }

  console.log('\nSetup concluido!');
  process.exit(0);
}

setup().catch(err => { console.error(err); process.exit(1); });
