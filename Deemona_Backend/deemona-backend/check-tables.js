const { Client } = require('pg');

const client = new Client({
  connectionString: 'postgresql://deemona:7emixYWmbq0TyVIz7nnaXh9VEHOwo4wk@dpg-d7cvl0f7f7vs73en74d0-a.oregon-postgres.render.com/deemona',
  ssl: { rejectUnauthorized: false }
});

async function checkTables() {
  await client.connect();
  const result = await client.query(`
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public'
  `);
  console.log('Tables:', result.rows);
  await client.end();
}

checkTables();