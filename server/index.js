const path = require('path');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '.env') });

const profileRoutes = require('./routes/profile');
const matchesRoutes = require('./routes/matches');
const foundersRoutes = require('./routes/founders');
const emailsRoutes = require('./routes/emails');
const outreachRoutes = require('./routes/outreach');

const app = express();
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/reachout';

const allowedOriginMatchers = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean)
  .map((pattern) => {
    const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
    return new RegExp(`^${escaped}$`);
  });

app.use(
  cors({
    origin(origin, callback) {
      const normalized = origin ? origin.replace(/\/+$/, '') : '';
      if (!origin || allowedOriginMatchers.some((re) => re.test(normalized))) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
  })
);
app.use(express.json());

// Simple health endpoint to confirm the API server is running
app.get('/api/health', (req, res) => {
  res.json({ ok: true, service: 'reachout-server' });
});

app.use('/api/profile', profileRoutes);
app.use('/api/matches', matchesRoutes);
app.use('/api/founders', foundersRoutes);
app.use('/api/emails', emailsRoutes);
app.use('/api/outreach', outreachRoutes);

// Central error handler so Multer, Mongoose, and route errors return clean JSON
app.use((err, req, res, next) => {
  console.error(err.message);
  const status = err.status || 400;
  res.status(status).json({ error: err.message || 'Unexpected server error.' });
});

// Connects to MongoDB first and then starts listening for HTTP requests
async function startServer() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log(`Connected to MongoDB at ${MONGODB_URI}`);

    app.listen(PORT, () => {
      console.log(`ReachOut server listening on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to connect to MongoDB:', err.message);
    process.exit(1);
  }
}

startServer();
