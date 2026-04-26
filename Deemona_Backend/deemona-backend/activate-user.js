const { Client } = require('pg');

const client = new Client({
  connectionString: 'postgresql://deemona:7emixYWmbq0TyVIz7nnaXh9VEHOwo4wk@dpg-d7cvl0f7f7vs73en74d0-a.oregon-postgres.render.com/deemona',
  ssl: { rejectUnauthorized: false }
});

async function activateUser(email) {
  try {
    console.log('Connecting to database...');
    await client.connect();
    
    // Update customers table (not users!)
    const result = await client.query(
      'UPDATE customers SET isactive = $1 WHERE email = $2 RETURNING email, isactive',
      [true, email]
    );
    
    if (result.rows.length === 0) {
      console.log('❌ Customer not found:', email);
    } else {
      console.log('✅ Customer account activated successfully!');
      console.log('   Email:', result.rows[0].email);
      console.log('   IsActive:', result.rows[0].isactive);
    }
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await client.end();
  }
}

const email = process.argv[2] || 'abhishek240575@gmail.com';
activateUser(email);