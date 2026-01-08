"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.query = query;
exports.getClient = getClient;
exports.transaction = transaction;
exports.checkHealth = checkHealth;
exports.closePool = closePool;
const pg_1 = require("pg");
// Create connection pool
const pool = new pg_1.Pool({
    connectionString: process.env.DATABASE_URL,
});
// Test connection on startup
pool.on('connect', () => {
    console.log('📦 Database connected');
});
pool.on('error', (err) => {
    console.error('Unexpected database error', err);
    process.exit(-1);
});
// Query helper
async function query(text, params) {
    const start = Date.now();
    const result = await pool.query(text, params);
    const duration = Date.now() - start;
    console.log('Executed query', { text: text.slice(0, 50), duration, rows: result.rowCount });
    return result;
}
// Get client for transactions
async function getClient() {
    const client = await pool.connect();
    const originalRelease = client.release.bind(client);
    // Override release to track if client was released
    let released = false;
    client.release = () => {
        if (!released) {
            released = true;
            originalRelease();
        }
    };
    return client;
}
// Transaction helper
async function transaction(callback) {
    const client = await getClient();
    try {
        await client.query('BEGIN');
        const result = await callback(client);
        await client.query('COMMIT');
        return result;
    }
    catch (error) {
        await client.query('ROLLBACK');
        throw error;
    }
    finally {
        client.release();
    }
}
// Health check
async function checkHealth() {
    try {
        await pool.query('SELECT 1');
        return true;
    }
    catch (error) {
        console.error('Database health check failed:', error);
        return false;
    }
}
// Graceful shutdown
async function closePool() {
    await pool.end();
    console.log('Database pool closed');
}
exports.default = {
    query,
    getClient,
    transaction,
    checkHealth,
    closePool,
};
//# sourceMappingURL=database.js.map