const { Client } = require('pg');

const client = new Client({
  connectionString: 'postgresql://deemona:7emixYWmbq0TyVIz7nnaXh9VEHOwo4wk@dpg-d7cvl0f7f7vs73en74d0-a.oregon-postgres.render.com/deemona',
  ssl: { rejectUnauthorized: false }
});

async function checkStatus() {
  await client.connect();
  const result = await client.query(
    'SELECT email, accountstatus FROM customers WHERE email = $1',
    ['abhishek240575@gmail.com']
  );
  
  if (result.rows.length === 0) {
    console.log('❌ Customer not found!');
  } else {
    console.log('Current status:', result.rows[0]);
  }
  await client.end();
}

checkStatus();