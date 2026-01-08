"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.app = void 0;
require("dotenv/config");
const fastify_1 = __importDefault(require("fastify"));
const cors_1 = __importDefault(require("@fastify/cors"));
const helmet_1 = __importDefault(require("@fastify/helmet"));
const rate_limit_1 = __importDefault(require("@fastify/rate-limit"));
const swagger_1 = __importDefault(require("@fastify/swagger"));
const swagger_ui_1 = __importDefault(require("@fastify/swagger-ui"));
const health_1 = require("./routes/health");
const auth_1 = require("./routes/auth");
const requests_1 = require("./routes/requests");
const error_handler_1 = require("./middlewares/error-handler");
const database_1 = __importDefault(require("./services/database"));
const redisService_1 = __importDefault(require("./services/redisService"));
const logger_1 = require("./utils/logger");
const app = (0, fastify_1.default)({
    logger: true,
});
exports.app = app;
// Register plugins
async function registerPlugins() {
    // Security
    await app.register(helmet_1.default);
    await app.register(cors_1.default, {
        origin: true,
        credentials: true,
    });
    // Rate limiting
    await app.register(rate_limit_1.default, {
        max: parseInt(process.env.RATE_LIMIT_MAX || '100'),
        timeWindow: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000'),
    });
    // Swagger documentation
    await app.register(swagger_1.default, {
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
            ],
        },
    });
    await app.register(swagger_ui_1.default, {
        routePrefix: '/docs',
        uiConfig: {
            docExpansion: 'list',
            deepLinking: false,
        },
    });
}
// Register routes
async function registerRoutes() {
    await app.register(health_1.healthRoutes, { prefix: '/health' });
    await app.register(auth_1.authRoutes, { prefix: '/auth' });
    await app.register(requests_1.requestRoutes); // Payment requests (includes /p/:shareCode public route)
}
// Error handler
app.setErrorHandler(error_handler_1.errorHandler);
// Graceful shutdown
async function gracefulShutdown() {
    logger_1.logger.info('Shutting down gracefully...');
    await app.close();
    await database_1.default.closePool();
    await redisService_1.default.closeRedis();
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
        const dbHealthy = await database_1.default.checkHealth();
        if (!dbHealthy) {
            throw new Error('Database connection failed');
        }
        logger_1.logger.info('Database connected');
        // Test Redis connection
        const redisHealthy = await redisService_1.default.checkHealth();
        if (!redisHealthy) {
            throw new Error('Redis connection failed');
        }
        logger_1.logger.info('Redis connected');
        const port = parseInt(process.env.PORT || '3000');
        await app.listen({ port, host: '0.0.0.0' });
        logger_1.logger.info(`Server running at http://localhost:${port}`);
        logger_1.logger.info(`API docs available at http://localhost:${port}/docs`);
    }
    catch (err) {
        logger_1.logger.error(err);
        process.exit(1);
    }
}
start();
//# sourceMappingURL=index.js.map