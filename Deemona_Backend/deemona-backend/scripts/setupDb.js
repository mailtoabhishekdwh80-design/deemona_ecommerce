'use strict';
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

const pool = new Pool({
  host:     process.env.DB_HOST || 'deemona-postgres',
  database: process.env.DB_NAME || 'deemona',
  user:     process.env.DB_USER || 'postgres',
  password: process.env.DB_PASS || 'DeemonaLocal123',
  port:     parseInt(process.env.DB_PORT || '5432'),
});

async function setup() {
  const client = await pool.connect();
  try {
    const schemaPath = path.join(__dirname, '../postgres_schema.sql');
    if (fs.existsSync(schemaPath)) {
      const schema = fs.readFileSync(schemaPath, 'utf8');
      await client.query(schema);
      console.log('PostgreSQL schema created!');
    } else {
      console.log('Schema file not found, skipping...');
    }
  } catch(err) {
    console.error('Schema error:', err.message);
  } finally {
    client.release();
    await pool.end();
  }
}

setup();
