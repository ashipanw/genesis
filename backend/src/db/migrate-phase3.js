const fs = require('fs');
const path = require('path');
const { pool } = require('./pool');

async function migrate() {
  try {
    const schema = fs.readFileSync(path.join(__dirname, 'schema-phase3.sql'), 'utf8');
    await pool.query(schema);
    console.log('✅ Phase 3 migration completed (current affairs, toppers, resources, events)');
  } catch (err) {
    console.error('❌ Phase 3 migration failed:', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

migrate();
