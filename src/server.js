require('dotenv').config();

const app = require('./app');

const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  console.log(`Health check endpoint: http://localhost:${PORT}/health`);
});

process.on('unhandledRejection', (err) => {
  console.error('[Unhandled Rejection]:');
  console.error(err.name, err.message);
  server.close(() => {
    process.exit(1);
  });
});
