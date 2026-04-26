const { Pool } = require('pg');
const pool = new Pool({ 
  connectionString: 'postgresql://deemona:7emixYWmbq0TyVIz7nnaXh9VEHOwo4wk@dpg-d7cvl0f7f7vs73en74d0-a.oregon-postgres.render.com/deemona', 
  ssl: { rejectUnauthorized: false } 
});

(async () => {
  try {
    const result = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'cartitems'
      ORDER BY ordinal_position
    `);
    console.log('CartItems columns:', result.rows);
    await pool.end();
    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
})();
