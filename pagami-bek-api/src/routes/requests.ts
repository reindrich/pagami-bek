import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { paymentRequestRepository } from '../repositories/paymentRequestRepository';
import { participantRepository } from '../repositories/participantRepository';
import { paymentEventRepository } from '../repositories/paymentEventRepository';
import userRepository from '../repositories/userRepository';
import redisService from '../services/redisService';
import tokenService from '../services/tokenService';
import phoneValidation from '../utils/phoneValidation';
import { 
  CreateRequestBody, 
  UpdateRequestBody,
  RequestQueryParams,
  PaymentRequestResponse,
  ParticipantResponse,
  RequestListResponse,
  ShareResponse,
  PublicRequestResponse,
  AMOUNT_LIMITS,
  RATE_LIMITS 
} from '../types/requests';

// Base URL for share links (should come from config)
const SHARE_BASE_URL = process.env.SHARE_BASE_URL || 'https://pagami.aw/p';

// Extend FastifyRequest to include user
interface AuthenticatedRequest extends FastifyRequest {
  user: {
    userId: string;
    phoneNumber: string;
  };
}

export async function requestRoutes(fastify: FastifyInstance) {
  // Authentication hook for protected routes
  const authenticate = async (request: FastifyRequest, reply: FastifyReply) => {
    const authHeader = request.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return reply.status(401).send({ error: 'Unauthorized', message: 'Missing or invalid token' });
    }

    const token = authHeader.substring(7);
    
    const payload = tokenService.verifyAccessToken(token);
    
    if (!payload) {
      return reply.status(401).send({ error: 'Unauthorized', message: 'Invalid or expired token' });
    }

    // Check if token is blacklisted
    const isBlacklisted = await redisService.isTokenBlacklisted(token);
    if (isBlacklisted) {
      return reply.status(401).send({ error: 'Unauthorized', message: 'Token has been revoked' });
    }

    (request as AuthenticatedRequest).user = {
      userId: payload.userId,
      phoneNumber: (payload as any).phoneNumber || ''
    };
  };

  // Helper to format request response
  const formatRequestResponse = async (
    request: any, 
    includeCreator: boolean = false
  ): Promise<PaymentRequestResponse> => {
    const participants = await participantRepository.findByRequestId(request.id);
    
    // Get user info for participants if available
    const participantResponses: ParticipantResponse[] = await Promise.all(
      participants.map(async (p) => {
        let displayName = null;
        if (p.user_id) {
          const user = await userRepository.findUserById(p.user_id);
          displayName = user?.display_name || null;
        }
        return {
          id: p.id,
          phoneNumber: p.phone_number,
          amount: parseFloat(p.amount.toString()),
          status: p.status,
          paidAt: p.paid_at?.toISOString() || null,
          displayName
        };
      })
    );

    const response: PaymentRequestResponse = {
      id: request.id,
      amount: parseFloat(request.amount.toString()),
      currency: request.currency,
      description: request.description,
      status: request.status,
      shareUrl: `${SHARE_BASE_URL}/${request.share_code}`,
      shareCode: request.share_code,
      isBillSplit: request.is_bill_split,
      participants: participantResponses,
      expiresAt: request.expires_at.toISOString(),
      createdAt: request.created_at.toISOString(),
      updatedAt: request.updated_at.toISOString()
    };

    if (includeCreator) {
      const creator = await userRepository.findUserById(request.creator_id);
      if (creator) {
        response.creator = {
          id: creator.id,
          displayName: creator.display_name || null,
          phoneNumber: creator.phone_number
        };
      }
    }

    return response;
  };

  // CREATE - POST /requests
  fastify.post<{ Body: CreateRequestBody }>(
    '/requests',
    { preHandler: authenticate },
    async (request, reply) => {
      const { userId, phoneNumber } = (request as AuthenticatedRequest).user;
      const { amount, currency, description, participants, splitType } = request.body;

      // Validate amount
      const limits = AMOUNT_LIMITS[currency];
      if (amount < limits.min || amount > limits.max) {
        return reply.status(400).send({
          error: 'ValidationError',
          message: `Amount must be between ${limits.min} and ${limits.max} ${currency}`
        });
      }

      // Rate limiting - check first
      const rateLimitCheck = await redisService.checkRateLimit('request_create', userId);
      if (!rateLimitCheck.allowed) {
        return reply.status(429).send({
          error: 'RateLimitExceeded',
          message: 'Too many requests created. Please try again later.',
          retryAfter: rateLimitCheck.resetIn
        });
      }
      
      // Increment rate limit counter
      await redisService.incrementRateLimit('request_create', userId);

      // Determine if this is a bill split
      const isBillSplit = (participants?.length || 0) > 1;

      // Create the payment request
      const paymentRequest = await paymentRequestRepository.create({
        creatorId: userId,
        amount,
        currency,
        description,
        isBillSplit
      });

      // Create participants
      if (participants && participants.length > 0) {
        const participantInputs = participants.map((p, index) => {
          // Calculate amount per participant
          let participantAmount: number;
          
          if (splitType === 'custom' && p.amount !== undefined) {
            participantAmount = p.amount;
          } else {
            // Equal split
            participantAmount = parseFloat((amount / participants.length).toFixed(2));
            
            // Adjust last participant for rounding
            if (index === participants.length - 1) {
              const totalOthers = participantAmount * (participants.length - 1);
              participantAmount = parseFloat((amount - totalOthers).toFixed(2));
            }
          }

          return {
            requestId: paymentRequest.id,
            phoneNumber: phoneValidation.validatePhoneNumber(p.phoneNumber).formatted || p.phoneNumber,
            amount: participantAmount
          };
        });

        // Validate custom split totals add up
        if (splitType === 'custom') {
          const totalCustom = participantInputs.reduce((sum, p) => sum + p.amount, 0);
          if (Math.abs(totalCustom - amount) > 0.01) {
            // Rollback: delete the created request
            await paymentRequestRepository.updateStatus(paymentRequest.id, 'cancelled');
            return reply.status(400).send({
              error: 'ValidationError',
              message: 'Custom split amounts must add up to total amount'
            });
          }
        }

        await participantRepository.createMany(participantInputs);
      } else {
        // Single request with no specific participant - create placeholder
        await participantRepository.create({
          requestId: paymentRequest.id,
          phoneNumber: 'pending',
          amount
        });
      }

      // Log creation event
      await paymentEventRepository.create({
        requestId: paymentRequest.id,
        eventType: 'created',
        metadata: { currency, amount, participantCount: participants?.length || 0 }
      });

      const response = await formatRequestResponse(paymentRequest);
      return reply.status(201).send(response);
    }
  );

  // LIST MY REQUESTS - GET /requests
  fastify.get<{ Querystring: RequestQueryParams }>(
    '/requests',
    { preHandler: authenticate },
    async (request, reply) => {
      const { userId } = (request as AuthenticatedRequest).user;
      const { status, page = 1, limit = 20 } = request.query;

      const { requests, total } = await paymentRequestRepository.findByCreator(userId, {
        status,
        page: Number(page),
        limit: Math.min(Number(limit), 50)
      });

      const formattedRequests = await Promise.all(
        requests.map(r => formatRequestResponse(r))
      );

      const response: RequestListResponse = {
        requests: formattedRequests,
        pagination: {
          page: Number(page),
          limit: Math.min(Number(limit), 50),
          total,
          totalPages: Math.ceil(total / Math.min(Number(limit), 50))
        }
      };

      return reply.send(response);
    }
  );

  // LIST RECEIVED REQUESTS - GET /requests/received
  fastify.get<{ Querystring: RequestQueryParams }>(
    '/requests/received',
    { preHandler: authenticate },
    async (request, reply) => {
      const { userId, phoneNumber } = (request as AuthenticatedRequest).user;
      const { status, page = 1, limit = 20 } = request.query;

      const { requests, total } = await paymentRequestRepository.findReceivedByUser(
        userId,
        phoneNumber,
        {
          status,
          page: Number(page),
          limit: Math.min(Number(limit), 50)
        }
      );

      const formattedRequests = await Promise.all(
        requests.map(r => formatRequestResponse(r, true))
      );

      const response: RequestListResponse = {
        requests: formattedRequests,
        pagination: {
          page: Number(page),
          limit: Math.min(Number(limit), 50),
          total,
          totalPages: Math.ceil(total / Math.min(Number(limit), 50))
        }
      };

      return reply.send(response);
    }
  );

  // GET SINGLE REQUEST - GET /requests/:id
  fastify.get<{ Params: { id: string } }>(
    '/requests/:id',
    { preHandler: authenticate },
    async (request, reply) => {
      const { userId, phoneNumber } = (request as AuthenticatedRequest).user;
      const { id } = request.params;

      const paymentRequest = await paymentRequestRepository.findById(id);
      
      if (!paymentRequest) {
        return reply.status(404).send({
          error: 'NotFound',
          message: 'Payment request not found'
        });
      }

      // Check if user is creator or participant
      const participants = await participantRepository.findByRequestId(id);
      const isCreator = paymentRequest.creator_id === userId;
      const isParticipant = participants.some(
        p => p.user_id === userId || p.phone_number === phoneNumber
      );

      if (!isCreator && !isParticipant) {
        return reply.status(403).send({
          error: 'Forbidden',
          message: 'You do not have access to this request'
        });
      }

      const response = await formatRequestResponse(paymentRequest, true);
      return reply.send(response);
    }
  );

  // UPDATE REQUEST - PATCH /requests/:id
  fastify.patch<{ Params: { id: string }; Body: UpdateRequestBody }>(
    '/requests/:id',
    { preHandler: authenticate },
    async (request, reply) => {
      const { userId } = (request as AuthenticatedRequest).user;
      const { id } = request.params;
      const { description, status } = request.body;

      const paymentRequest = await paymentRequestRepository.findById(id);
      
      if (!paymentRequest) {
        return reply.status(404).send({
          error: 'NotFound',
          message: 'Payment request not found'
        });
      }

      // Only creator can update
      if (paymentRequest.creator_id !== userId) {
        return reply.status(403).send({
          error: 'Forbidden',
          message: 'Only the creator can update this request'
        });
      }

      // Can only cancel pending requests
      if (status === 'cancelled') {
        if (paymentRequest.status !== 'pending') {
          return reply.status(400).send({
            error: 'InvalidOperation',
            message: 'Only pending requests can be cancelled'
          });
        }

        await paymentRequestRepository.updateStatus(id, 'cancelled');
        await paymentEventRepository.create({
          requestId: id,
          eventType: 'cancelled'
        });
      }

      if (description !== undefined) {
        await paymentRequestRepository.updateDescription(id, description);
      }

      const updated = await paymentRequestRepository.findById(id);
      const response = await formatRequestResponse(updated!);
      return reply.send(response);
    }
  );

  // SEND REMINDER - POST /requests/:id/remind
  fastify.post<{ Params: { id: string }; Body?: { participantId?: string } }>(
    '/requests/:id/remind',
    { preHandler: authenticate },
    async (request, reply) => {
      const { userId } = (request as AuthenticatedRequest).user;
      const { id } = request.params;
      const { participantId } = request.body || {};

      const paymentRequest = await paymentRequestRepository.findById(id);
      
      if (!paymentRequest) {
        return reply.status(404).send({
          error: 'NotFound',
          message: 'Payment request not found'
        });
      }

      if (paymentRequest.creator_id !== userId) {
        return reply.status(403).send({
          error: 'Forbidden',
          message: 'Only the creator can send reminders'
        });
      }

      if (paymentRequest.status !== 'pending') {
        return reply.status(400).send({
          error: 'InvalidOperation',
          message: 'Can only send reminders for pending requests'
        });
      }

      // Rate limit reminders - check first
      const rateLimitCheck = await redisService.checkRateLimit('reminder_send', userId);
      if (!rateLimitCheck.allowed) {
        return reply.status(429).send({
          error: 'RateLimitExceeded',
          message: 'Too many reminders sent. Please try again tomorrow.',
          retryAfter: rateLimitCheck.resetIn
        });
      }

      const participants = await participantRepository.findByRequestId(id);
      const pendingParticipants = participants.filter(p => p.status === 'pending');

      if (pendingParticipants.length === 0) {
        return reply.status(400).send({
          error: 'InvalidOperation',
          message: 'No pending participants to remind'
        });
      }

      // If specific participant, remind only them
      const toRemind = participantId 
        ? pendingParticipants.filter(p => p.id === participantId)
        : pendingParticipants;

      // Check 24-hour limit for each participant
      const remindedParticipants: string[] = [];
      for (const participant of toRemind) {
        const canSend = await participantRepository.canSendReminder(participant.id);
        if (canSend) {
          await participantRepository.updateReminderSent(participant.id);
          remindedParticipants.push(participant.phone_number);
          
          await paymentEventRepository.create({
            requestId: id,
            participantId: participant.id,
            eventType: 'reminded'
          });

          // TODO: Send actual reminder notification (SMS/Push)
        }
      }

      // Only increment rate limit if we actually sent reminders
      if (remindedParticipants.length > 0) {
        await redisService.incrementRateLimit('reminder_send', userId);
      }

      return reply.send({
        message: 'Reminders sent',
        remindedCount: remindedParticipants.length,
        remindedPhones: remindedParticipants.map(p => p.replace(/\d(?=\d{4})/g, '*'))
      });
    }
  );

  // MARK AS PAID - POST /requests/:id/pay (for participants to mark their portion as paid)
  fastify.post<{ Params: { id: string }; Body?: { participantId?: string } }>(
    '/requests/:id/pay',
    { preHandler: authenticate },
    async (request, reply) => {
      const { userId, phoneNumber } = (request as AuthenticatedRequest).user;
      const { id } = request.params;

      const paymentRequest = await paymentRequestRepository.findById(id);
      
      if (!paymentRequest) {
        return reply.status(404).send({
          error: 'NotFound',
          message: 'Payment request not found'
        });
      }

      if (paymentRequest.status !== 'pending') {
        return reply.status(400).send({
          error: 'InvalidOperation',
          message: 'This request is no longer pending'
        });
      }

      // Find the participant entry for this user
      const participants = await participantRepository.findByRequestId(id);
      const myParticipation = participants.find(
        p => p.user_id === userId || p.phone_number === phoneNumber
      );

      if (!myParticipation) {
        return reply.status(403).send({
          error: 'Forbidden',
          message: 'You are not a participant in this request'
        });
      }

      if (myParticipation.status === 'paid') {
        return reply.status(400).send({
          error: 'InvalidOperation',
          message: 'Already marked as paid'
        });
      }

      await participantRepository.markAsPaid(myParticipation.id);
      
      await paymentEventRepository.create({
        requestId: id,
        participantId: myParticipation.id,
        eventType: 'paid',
        metadata: { amount: myParticipation.amount }
      });

      // Check if all participants have paid
      const statusCounts = await participantRepository.countByRequestStatus(id);
      if (statusCounts.paid === statusCounts.total) {
        await paymentRequestRepository.updateStatus(id, 'paid');
      }

      const response = await formatRequestResponse(paymentRequest);
      return reply.send(response);
    }
  );

  // GET SHARE INFO - GET /requests/:id/share
  fastify.get<{ Params: { id: string } }>(
    '/requests/:id/share',
    { preHandler: authenticate },
    async (request, reply) => {
      const { userId } = (request as AuthenticatedRequest).user;
      const { id } = request.params;

      const paymentRequest = await paymentRequestRepository.findById(id);
      
      if (!paymentRequest) {
        return reply.status(404).send({
          error: 'NotFound',
          message: 'Payment request not found'
        });
      }

      if (paymentRequest.creator_id !== userId) {
        return reply.status(403).send({
          error: 'Forbidden',
          message: 'Only the creator can share this request'
        });
      }

      const shareUrl = `${SHARE_BASE_URL}/${paymentRequest.share_code}`;
      const amount = `${paymentRequest.currency} ${paymentRequest.amount}`;
      const desc = paymentRequest.description ? ` - ${paymentRequest.description}` : '';

      // Log share event
      await paymentEventRepository.create({
        requestId: id,
        eventType: 'shared'
      });

      const response: ShareResponse = {
        shareUrl,
        shareCode: paymentRequest.share_code,
        message: {
          whatsapp: `💸 Pagami-Bek! ${amount}${desc}\n\n${shareUrl}`,
          sms: `Pagami-Bek request: ${amount}${desc} - ${shareUrl}`
        }
      };

      return reply.send(response);
    }
  );

  // PUBLIC - View request by share code - GET /p/:shareCode
  fastify.get<{ Params: { shareCode: string } }>(
    '/p/:shareCode',
    async (request, reply) => {
      const { shareCode } = request.params;

      const paymentRequest = await paymentRequestRepository.findByShareCode(shareCode);
      
      if (!paymentRequest) {
        return reply.status(404).send({
          error: 'NotFound',
          message: 'Payment request not found or has expired'
        });
      }

      // Log view event
      await paymentEventRepository.create({
        requestId: paymentRequest.id,
        eventType: 'viewed',
        metadata: { ip: request.ip }
      });

      const creator = await userRepository.findUserById(paymentRequest.creator_id);

      const response: PublicRequestResponse = {
        id: paymentRequest.id,
        amount: parseFloat(paymentRequest.amount.toString()),
        currency: paymentRequest.currency,
        description: paymentRequest.description,
        status: paymentRequest.status,
        creator: {
          displayName: creator?.display_name || null,
          phoneNumber: creator?.phone_number.replace(/\d(?=\d{4})/g, '*') || 'Unknown'
        },
        expiresAt: paymentRequest.expires_at.toISOString(),
        createdAt: paymentRequest.created_at.toISOString()
      };

      return reply.send(response);
    }
  );

  // GET STATS - GET /requests/stats
  fastify.get(
    '/requests/stats',
    { preHandler: authenticate },
    async (request, reply) => {
      const { userId } = (request as AuthenticatedRequest).user;

      const stats = await paymentRequestRepository.getStats(userId);
      return reply.send(stats);
    }
  );
}
