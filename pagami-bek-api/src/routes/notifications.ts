import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { authenticate } from '../middlewares/authenticate';
import { notificationRepository } from '../repositories/notificationRepository';
import { z } from 'zod';

// Validation schemas
const registerTokenSchema = z.object({
  token: z.string().min(1).max(500),
  platform: z.enum(['ios', 'android']),
  deviceId: z.string().max(255).optional(),
});

const updatePreferencesSchema = z.object({
  paymentRequests: z.boolean().optional(),
  paymentReminders: z.boolean().optional(),
  paymentReceived: z.boolean().optional(),
  marketing: z.boolean().optional(),
});

export async function notificationRoutes(fastify: FastifyInstance) {
  // Register push token
  fastify.post<{
    Body: z.infer<typeof registerTokenSchema>;
  }>(
    '/notifications/token',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const validated = registerTokenSchema.parse(request.body);
      const userId = (request as any).userId as number;

      await notificationRepository.upsertToken({
        userId,
        token: validated.token,
        platform: validated.platform,
        deviceId: validated.deviceId,
      });

      return reply.status(201).send({ message: 'Token registered' });
    }
  );

  // Unregister push token
  fastify.delete<{
    Body: { token: string };
  }>(
    '/notifications/token',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const { token } = request.body;

      if (!token) {
        return reply.status(400).send({ error: 'Token is required' });
      }

      await notificationRepository.deactivateToken(token);

      return reply.status(200).send({ message: 'Token unregistered' });
    }
  );

  // Get notification preferences
  fastify.get(
    '/notifications/preferences',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const userId = (request as any).userId as number;

      let prefs = await notificationRepository.getPreferences(userId);
      
      // Return defaults if no preferences set
      if (!prefs) {
        prefs = await notificationRepository.upsertPreferences(userId, {});
      }

      return reply.send({
        paymentRequests: prefs.payment_requests,
        paymentReminders: prefs.payment_reminders,
        paymentReceived: prefs.payment_received,
        marketing: prefs.marketing,
      });
    }
  );

  // Update notification preferences
  fastify.patch<{
    Body: z.infer<typeof updatePreferencesSchema>;
  }>(
    '/notifications/preferences',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const validated = updatePreferencesSchema.parse(request.body);
      const userId = (request as any).userId as number;

      const prefs = await notificationRepository.upsertPreferences(userId, {
        payment_requests: validated.paymentRequests,
        payment_reminders: validated.paymentReminders,
        payment_received: validated.paymentReceived,
        marketing: validated.marketing,
      });

      return reply.send({
        paymentRequests: prefs.payment_requests,
        paymentReminders: prefs.payment_reminders,
        paymentReceived: prefs.payment_received,
        marketing: prefs.marketing,
      });
    }
  );

  // Get notifications list
  fastify.get<{
    Querystring: { page?: string; limit?: string };
  }>(
    '/notifications',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const userId = (request as any).userId as number;
      const page = parseInt(request.query.page || '1');
      const limit = Math.min(parseInt(request.query.limit || '20'), 50);

      const { notifications, total } = await notificationRepository.getNotifications(userId, page, limit);
      const unreadCount = await notificationRepository.getUnreadCount(userId);

      return reply.send({
        notifications: notifications.map((n) => ({
          id: n.id.toString(),
          type: n.type,
          title: n.title,
          body: n.body,
          data: n.data,
          read: n.read,
          createdAt: n.created_at.toISOString(),
        })),
        unreadCount,
        hasMore: page * limit < total,
        total,
      });
    }
  );

  // Get unread count
  fastify.get(
    '/notifications/unread-count',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const userId = (request as any).userId as number;
      const count = await notificationRepository.getUnreadCount(userId);

      return reply.send({ count });
    }
  );

  // Mark notification as read
  fastify.post<{
    Params: { notificationId: string };
  }>(
    '/notifications/:notificationId/read',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const userId = (request as any).userId as number;
      const notificationId = parseInt(request.params.notificationId);

      if (isNaN(notificationId)) {
        return reply.status(400).send({ error: 'Invalid notification ID' });
      }

      await notificationRepository.markAsRead(notificationId, userId);

      return reply.send({ message: 'Marked as read' });
    }
  );

  // Mark all notifications as read
  fastify.post(
    '/notifications/read-all',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const userId = (request as any).userId as number;

      await notificationRepository.markAllAsRead(userId);

      return reply.send({ message: 'All notifications marked as read' });
    }
  );

  // Delete a notification
  fastify.delete<{
    Params: { notificationId: string };
  }>(
    '/notifications/:notificationId',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const userId = (request as any).userId as number;
      const notificationId = parseInt(request.params.notificationId);

      if (isNaN(notificationId)) {
        return reply.status(400).send({ error: 'Invalid notification ID' });
      }

      await notificationRepository.deleteNotification(notificationId, userId);

      return reply.send({ message: 'Notification deleted' });
    }
  );

  // Delete all notifications
  fastify.delete(
    '/notifications',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const userId = (request as any).userId as number;

      await notificationRepository.deleteAllNotifications(userId);

      return reply.send({ message: 'All notifications deleted' });
    }
  );
}

export default notificationRoutes;
