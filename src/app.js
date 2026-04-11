const express = require('express');
const cors = require('cors');
const apiRoutes = require('./routes/api');

const app = express();

app.use(cors());
app.use(express.json());
app.use('/api', apiRoutes);

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

app.use((err, req, res, next) => {
  console.error(`[Global Error] ${req.method} ${req.originalUrl}:`, err.message);

  const statusCode = err.status || 500;

  res.status(statusCode).json({
    error: statusCode === 500 ? 'Internal Server Error' : 'Client Error',
    message: err.message,
  });
});

module.exports = app;
