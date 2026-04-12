require('dotenv').config();

const app = require('./app');
const { pool } = require('./config/db');
const scannerService = require('./services/scannerService');

const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, async () => {
  console.log(`Server is running on port ${PORT}`);
  console.log(`Health check endpoint: http://localhost:${PORT}/health`);

  try {
    const res = await pool.query('SELECT NOW()');
    console.log('Database connected at:', res.rows[0].now);

    scannerService.start();
  } catch (err) {
    console.error('Database connection error:', err);
  }
});

process.on('unhandledRejection', (err) => {
  console.error('[Unhandled Rejection]:');
  console.error(err.name, err.message);
  server.close(() => {
    process.exit(1);
  });
});
