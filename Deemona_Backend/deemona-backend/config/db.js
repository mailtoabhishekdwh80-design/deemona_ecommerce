const { Pool } = require('pg');

// Create PostgreSQL connection pool
const pgPool = new Pool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
  port: parseInt(process.env.DB_PORT) || 5432,
  ssl: process.env.DB_SSL === 'true' ? {
    rejectUnauthorized: false
  } : false,
  max: 20,
  idleTimeoutMillis: 30000,
  // Neon's free compute suspends when idle; a cold connect can take several seconds, so 2s caused random 500s
  connectionTimeoutMillis: parseInt(process.env.DB_CONNECT_TIMEOUT_MS) || 15000,
  keepAlive: true,
});

// MySQL-compatible wrapper for PostgreSQL
// This allows MySQL-style code (pool.getConnection(), conn.execute(), etc.) to work with PostgreSQL
const pool = {
  /**
   * Get a connection from the pool (MySQL-compatible)
   * Returns a wrapper object that mimics MySQL connection methods
   */
  async getConnection() {
    const client = await pgPool.connect();
    
    return {
      /**
       * Execute a query with parameters (MySQL-compatible)
       * Converts MySQL ? placeholders to PostgreSQL $1, $2, etc.
       */
      async execute(sql, params = []) {
        try {
          // Convert MySQL placeholders (?) to PostgreSQL ($1, $2, etc.)
          let pgSql = sql;
          let paramIndex = 1;
          pgSql = pgSql.replace(/\?/g, () => `$${paramIndex++}`);
          
          const result = await client.query(pgSql, params);
          
          // Return in MySQL format: [[rows], [fields]]
          return [[result.rows], [result.fields || []]];
        } catch (error) {
          console.error('Query error:', error.message);
          throw error;
        }
      },
      
      /**
       * Execute a query (alternative method)
       */
      async query(sql, params = []) {
        try {
          let pgSql = sql;
          let paramIndex = 1;
          pgSql = pgSql.replace(/\?/g, () => `$${paramIndex++}`);
          
          const result = await client.query(pgSql, params);
          return [result.rows, result.fields || []];
        } catch (error) {
          console.error('Query error:', error.message);
          throw error;
        }
      },
      
      /**
       * Begin a transaction
       */
      async beginTransaction() {
        await client.query('BEGIN');
      },
      
      /**
       * Commit the current transaction
       */
      async commit() {
        await client.query('COMMIT');
      },
      
      /**
       * Rollback the current transaction
       */
      async rollback() {
        await client.query('ROLLBACK');
      },
      
      /**
       * Release the connection back to the pool
       */
      release() {
        client.release();
      },
      
      /**
       * Get the underlying PostgreSQL client (for advanced use)
       */
      getClient() {
        return client;
      }
    };
  },
  
  /**
   * Direct query method (for simple queries without transactions)
   */
  async query(sql, params = []) {
    try {
      let pgSql = sql;
      let paramIndex = 1;
      pgSql = pgSql.replace(/\?/g, () => `$${paramIndex++}`);
      
      const result = await pgPool.query(pgSql, params);
      return [result.rows, result.fields || []];
    } catch (error) {
      console.error('Direct query error:', error.message);
      throw error;
    }
  },
  
  /**
   * Direct execute method (MySQL-compatible)
   * For queries like: pool.execute("SELECT * FROM table WHERE id = ?", [1])
   */
  async execute(sql, params = []) {
    try {
      let pgSql = sql;
      let paramIndex = 1;
      pgSql = pgSql.replace(/\?/g, () => `$${paramIndex++}`);
      
      const result = await pgPool.query(pgSql, params);
      // Return in MySQL execute format: [[rows], [fields]]
      return [[result.rows], [result.fields || []]];
    } catch (error) {
      console.error('Direct execute error:', error.message);
      throw error;
    }
  },
  
  /**
   * End all connections in the pool (for graceful shutdown)
   */
  async end() {
    await pgPool.end();
  }
};

// Test database connection on startup
pgPool.query('SELECT NOW() as now, version() as version')
  .then(result => {
    console.log('✅ PostgreSQL Database Connected Successfully');
    console.log('   Server Time:', result.rows[0].now);
    console.log('   PostgreSQL Version:', result.rows[0].version.split(' ')[1]);
  })
  .catch(err => {
    console.error('❌ PostgreSQL Connection Failed:');
    console.error('   Error:', err.message);
    console.error('   Host:', process.env.DB_HOST);
    console.error('   Database:', process.env.DB_NAME);
    console.error('   User:', process.env.DB_USER);
  });

// Handle pool errors
pgPool.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error:', err);
});

module.exports = pool;
