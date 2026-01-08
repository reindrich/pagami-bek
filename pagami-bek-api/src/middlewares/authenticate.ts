import { FastifyRequest, FastifyReply } from 'fastify';
import tokenService from '../services/tokenService';

declare module 'fastify' {
  interface FastifyRequest {
    userId?: number;
    sessionId?: string;
  }
}

export async function authenticate(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  const authHeader = request.headers.authorization;

  if (!authHeader?.startsWith('Bearer ')) {
    return reply.status(401).send({
      success: false,
      error: 'Authorization required',
    });
  }

  const token = authHeader.slice(7);
  const payload = tokenService.verifyAccessToken(token);

  if (!payload) {
    return reply.status(401).send({
      success: false,
      error: 'Invalid or expired token',
    });
  }

  // Attach user info to request
  request.userId = parseInt(payload.userId, 10);
  request.sessionId = payload.sessionId;
}

export default authenticate;
