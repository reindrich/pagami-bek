import 'dotenv/config';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';

import { healthRoutes } from './routes/health';
import { authRoutes } from './routes/auth';
import { requestRoutes } from './routes/requests';
import { contactRoutes } from './routes/contacts';
import { landingRoutes } from './routes/landing';
import { notificationRoutes } from './routes/notifications';
import { errorHandler } from './middlewares/error-handler';
import db from './services/database';
import redis from './services/redisService';
import { logger } from './utils/logger';

const app = Fastify({
  logger: true,
});

// Register plugins
async function registerPlugins() {
  // Security
  await app.register(helmet);
  await app.register(cors, {
    origin: true,
    credentials: true,
  });

  // Rate limiting
  await app.register(rateLimit, {
    max: parseInt(process.env.RATE_LIMIT_MAX || '100'),
    timeWindow: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000'),
  });

  // Swagger documentation
  await app.register(swagger, {
    openapi: {
      info: {
        title: 'Pagami-Bek API',
        description: 'Bill splitting and payment request API for Aruba',
        version: '1.0.0',
      },
      servers: [
        {
          url: `http://localhost:${process.env.PORT || 3000}`,
          description: 'Development server',
        },
      ],
      tags: [
        { name: 'Health', description: 'Health check endpoints' },
        { name: 'Auth', description: 'Authentication endpoints' },
        { name: 'Requests', description: 'Payment request endpoints' },
        { name: 'Contacts', description: 'Contact management endpoints' },
      ],
    },
  });

  await app.register(swaggerUi, {
    routePrefix: '/docs',
    uiConfig: {
      docExpansion: 'list',
      deepLinking: false,
    },
  });
}

// Register routes
async function registerRoutes() {
  await app.register(healthRoutes, { prefix: '/health' });
  await app.register(authRoutes, { prefix: '/auth' });
  await app.register(requestRoutes);  // Payment requests (includes /p/:shareCode public route)
  await app.register(contactRoutes);  // Contact management
  await app.register(landingRoutes);  // HTML landing pages for payment links
  await app.register(notificationRoutes);  // Push notifications
}

// Error handler
app.setErrorHandler(errorHandler);

// Graceful shutdown
async function gracefulShutdown() {
  logger.info('Shutting down gracefully...');
  await app.close();
  await db.closePool();
  await redis.closeRedis();
  process.exit(0);
}

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

// Start server
async function start() {
  try {
    await registerPlugins();
    await registerRoutes();

    // Test database connection
    const dbHealthy = await db.checkHealth();
    if (!dbHealthy) {
      throw new Error('Database connection failed');
    }
    logger.info('Database connected');

    // Test Redis connection
    const redisHealthy = await redis.checkHealth();
    if (!redisHealthy) {
      throw new Error('Redis connection failed');
    }
    logger.info('Redis connected');

    const port = parseInt(process.env.PORT || '3000');
    await app.listen({ port, host: '0.0.0.0' });
    
    logger.info(`Server running at http://localhost:${port}`);
    logger.info(`API docs available at http://localhost:${port}/docs`);
  } catch (err) {
    logger.error(err);
    process.exit(1);
  }
}

start();

export { app };
