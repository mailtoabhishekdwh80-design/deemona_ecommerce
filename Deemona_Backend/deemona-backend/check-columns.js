const { Client } = require('pg');

const client = new Client({
  connectionString: 'postgresql://deemona:7emixYWmbq0TyVIz7nnaXh9VEHOwo4wk@dpg-d7cvl0f7f7vs73en74d0-a.oregon-postgres.render.com/deemona',
  ssl: { rejectUnauthorized: false }
});

async function checkColumns() {
  await client.connect();
  const result = await client.query(`
    SELECT column_name, data_type 
    FROM information_schema.columns 
    WHERE table_name = 'customers'
    ORDER BY ordinal_position
  `);
  console.log('Customers table columns:');
  result.rows.forEach(row => {
    console.log(`  ${row.column_name} (${row.data_type})`);
  });
  await client.end();
}

checkColumns();