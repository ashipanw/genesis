const fs = require('fs');
const path = require('path');
const { pool } = require('./pool');

async function migrate() {
  try {
    const schema = fs.readFileSync(path.join(__dirname, 'schema-phase2.sql'), 'utf8');
    await pool.query(schema);
    console.log('✅ Phase 2 migration completed (tests, payments, notifications)');
  } catch (err) {
    console.error('❌ Phase 2 migration failed:', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

migrate();
