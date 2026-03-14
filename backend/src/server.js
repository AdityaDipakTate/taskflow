require('dotenv').config();
const express      = require('express');
const helmet       = require('helmet');
const cors         = require('cors');
const cookieParser = require('cookie-parser');
const rateLimit    = require('express-rate-limit');

const authRoutes  = require('./routes/auth.routes');
const taskRoutes  = require('./routes/task.routes');
const { errorHandler, notFound } = require('./middleware/error.middleware');
const { pool } = require('./config/database');

const app  = express();
const PORT = process.env.PORT || 5000;

app.use(helmet());

app.use(cors({
  origin:         process.env.CLIENT_URL || 'http://localhost:5173',
  credentials:    true,
  methods:        ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  // FIX: Removed 'Authorization' — auth is via HTTP-only cookie only.
  allowedHeaders: ['Content-Type'],
}));

const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, max: 200,
  standardHeaders: true, legacyHeaders: false,
  message: { success: false, message: 'Too many requests. Please try again later.' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, max: 20,
  standardHeaders: true, legacyHeaders: false,
  message: { success: false, message: 'Too many auth attempts. Please try again later.' },
});

// FIX #11 [LOW]: Rate-limit the health endpoint to prevent DB pool exhaustion attacks.
const healthLimiter = rateLimit({ windowMs: 60 * 1000, max: 10 });

app.use(globalLimiter);
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(cookieParser(process.env.COOKIE_SECRET));

app.get('/health', healthLimiter, async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ success: true, status: 'healthy', timestamp: new Date().toISOString() });
  } catch {
    res.status(503).json({ success: false, status: 'unhealthy' });
  }
});

app.use('/api/auth',  authLimiter, authRoutes);
app.use('/api/tasks', taskRoutes);
app.use(notFound);
app.use(errorHandler);

const server = app.listen(PORT, () => {
  console.log(`\n🚀 TaskFlow API running on http://localhost:${PORT}`);
  console.log(`   Environment : ${process.env.NODE_ENV || 'development'}`);
  console.log(`   Health check: http://localhost:${PORT}/health\n`);
});

const shutdown = async (signal) => {
  console.log(`\n[Server] Received ${signal}. Shutting down gracefully…`);
  server.close(async () => { await pool.end(); process.exit(0); });
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT',  () => shutdown('SIGINT'));

// FIX #5 [HIGH]: Must exit on unhandledRejection — process is in unknown state.
// Previously just logged and continued, leaving corrupted state running.
process.on('unhandledRejection', (reason) => {
  console.error('[Server] Unhandled Rejection — initiating shutdown:', reason);
  server.close(() => process.exit(1));
});
process.on('uncaughtException', (err) => {
  console.error('[Server] Uncaught Exception — initiating shutdown:', err.message);
  process.exit(1);
});
