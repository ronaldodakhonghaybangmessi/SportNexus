import './config.js';
import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { connectDatabase } from './db/database.js';
import { getJwtSecret } from './utils/auth.js';
import authRoutes from './routes/authRoutes.js';
import catalogRoutes from './routes/catalogRoutes.js';
import cartRoutes from './routes/cartRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import warehouseRoutes from './routes/warehouseRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FRONTEND_DIST = path.resolve(__dirname, '..', '..', 'frontend', 'dist');

const app = express();
const PORT = Number(process.env.PORT || 4000);

app.set('json replacer', (key, value) => (key === '_id' || key === '__v' ? undefined : value));
app.use(cors());
app.use(express.json({ limit: '2mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    status: mongoose.connection.readyState === 1 ? 'ok' : 'unavailable',
    service: 'SportNexus API',
    database: mongoose.connection.readyState === 1 ? 'mongodb' : 'disconnected',
    timestamp: new Date().toISOString(),
  });
});

// Mount API routes
app.use('/api/auth', authRoutes);
app.use('/api/catalog', catalogRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/warehouse', warehouseRoutes);
app.use('/api/admin', adminRoutes);

// Phục vụ frontend đã build (nếu chạy chế độ production 1 port)
if (fs.existsSync(FRONTEND_DIST)) {
  app.use(express.static(FRONTEND_DIST));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(FRONTEND_DIST, 'index.html'));
  });
}

// Global error handler
app.use((err, _req, res, _next) => {
  console.error('[SportNexus API Error]', err);
  const status = Number.isInteger(err.status) && err.status >= 400 && err.status < 500 ? err.status : 500;
  res.status(status).json({
    error: status === 500 ? 'Đã xảy ra lỗi hệ thống nội bộ.' : err.message,
  });
});

async function startServer() {
  getJwtSecret();
  await connectDatabase();
  app.listen(PORT, () => {
    console.log(`SportNexus Backend running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[SportNexus startup error]', err);
  process.exitCode = 1;
});
