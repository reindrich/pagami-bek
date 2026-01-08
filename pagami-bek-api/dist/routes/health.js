"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.healthRoutes = healthRoutes;
const database_1 = __importDefault(require("../services/database"));
const redisService_1 = __importDefault(require("../services/redisService"));
async function healthRoutes(app) {
    app.get('/', {
        schema: {
            tags: ['Health'],
            summary: 'Health check',
            description: 'Check if the API and its dependencies are healthy',
            response: {
                200: {
                    type: 'object',
                    properties: {
                        status: { type: 'string' },
                        timestamp: { type: 'string', format: 'date-time' },
                        services: {
                            type: 'object',
                            properties: {
                                database: { type: 'string' },
                                redis: { type: 'string' },
                            },
                        },
                        version: { type: 'string' },
                    },
                },
                503: {
                    type: 'object',
                    properties: {
                        status: { type: 'string' },
                        timestamp: { type: 'string', format: 'date-time' },
                        services: {
                            type: 'object',
                            properties: {
                                database: { type: 'string' },
                                redis: { type: 'string' },
                            },
                        },
                        version: { type: 'string' },
                    },
                },
            },
        },
    }, async (request, reply) => {
        let dbStatus = 'disconnected';
        let redisStatus = 'disconnected';
        // Check database
        try {
            const dbHealthy = await database_1.default.checkHealth();
            dbStatus = dbHealthy ? 'connected' : 'disconnected';
        }
        catch (error) {
            dbStatus = 'disconnected';
        }
        // Check Redis
        try {
            const redisHealthy = await redisService_1.default.checkHealth();
            redisStatus = redisHealthy ? 'connected' : 'disconnected';
        }
        catch (error) {
            redisStatus = 'disconnected';
        }
        const allHealthy = dbStatus === 'connected' && redisStatus === 'connected';
        const status = allHealthy ? 'ok' : dbStatus === 'connected' || redisStatus === 'connected' ? 'degraded' : 'unhealthy';
        const response = {
            status,
            timestamp: new Date().toISOString(),
            services: {
                database: dbStatus,
                redis: redisStatus,
            },
            version: '1.0.0',
        };
        return reply.code(allHealthy ? 200 : 503).send(response);
    });
    app.get('/ready', {
        schema: {
            tags: ['Health'],
            summary: 'Readiness check',
            description: 'Check if the API is ready to accept traffic',
            response: {
                200: {
                    type: 'object',
                    properties: {
                        ready: { type: 'boolean' },
                    },
                },
                503: {
                    type: 'object',
                    properties: {
                        ready: { type: 'boolean' },
                    },
                },
            },
        },
    }, async (request, reply) => {
        try {
            const dbHealthy = await database_1.default.checkHealth();
            const redisHealthy = await redisService_1.default.checkHealth();
            if (dbHealthy && redisHealthy) {
                return reply.send({ ready: true });
            }
            return reply.code(503).send({ ready: false });
        }
        catch (error) {
            return reply.code(503).send({ ready: false });
        }
    });
    app.get('/live', {
        schema: {
            tags: ['Health'],
            summary: 'Liveness check',
            description: 'Check if the API process is alive',
            response: {
                200: {
                    type: 'object',
                    properties: {
                        alive: { type: 'boolean' },
                    },
                },
            },
        },
    }, async (request, reply) => {
        return reply.send({ alive: true });
    });
}
//# sourceMappingURL=health.js.map