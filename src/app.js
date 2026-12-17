import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import env from './config/env.js';
import { databaseState } from './config/db.js';
import routes from './routes/index.js';
import { errorHandler, notFound } from './middleware/error.js';

const app = express();

const allowedOrigins = env.corsOrigin
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(compression());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} is not allowed by CORS.`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  }),
);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));

app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    message: 'HotShot Caffeine API is healthy.',
    data: {
      status: 'ok',
      uptime: Math.round(process.uptime()),
      environment: env.nodeEnv,
      database: databaseState(),
      timestamp: new Date().toISOString(),
    },
  });
});

const limiter = rateLimit({
  windowMs: env.rateLimitWindowMs,
  max: env.rateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.nodeEnv === 'test',
  message: {
    success: false,
    message: 'Too many requests. Please try again later.',
  },
});
app.use('/api', limiter);

app.get('/api', (_req, res) => {
  res.json({
    success: true,
    message: 'Welcome to the HotShot Caffeine API.',
    data: {
      version: '1.0.0',
      documentation: 'See backend/README.md and backend/docs/API.md',
      endpointGroups: {
        auth: '/api/auth',
        categories: '/api/categories',
        products: '/api/products',
        orders: '/api/orders',
        messages: '/api/messages',
        reviews: '/api/reviews',
        reports: '/api/reports',
        settings: '/api/settings',
        promos: '/api/promos',
        dashboard: '/api/dashboard',
        heroSlides: '/api/hero-slides',
        uploads: '/api/uploads',
      },
    },
  });
});

app.get('/', (_req, res) => {
  res.json({
    success: true,
    message: 'HotShot Caffeine backend is running. Use /api.',
  });
});

app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

export default app;
