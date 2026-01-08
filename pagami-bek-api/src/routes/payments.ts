import { FastifyInstance } from 'fastify';
import { authenticate } from '../middlewares/authenticate';
import { paymentProviderService, PaymentMethod } from '../services/paymentProviderService';
import { paymentRequestRepository } from '../repositories/paymentRequestRepository';
import { z } from 'zod';

const initiatePaymentSchema = z.object({
  requestId: z.string(),
  method: z.enum(['ideal', 'banktransfer', 'creditcard', 'paypal', 'applepay', 'googlepay']).optional(),
});

const webhookSchema = z.object({
  id: z.string(),
});

export async function paymentRoutes(fastify: FastifyInstance) {
  // Get available payment methods for a request
  fastify.get<{
    Params: { requestId: string };
  }>(
    '/payments/:requestId/methods',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const { requestId } = request.params;

      const paymentRequest = await paymentRequestRepository.findById(requestId);
      if (!paymentRequest) {
        return reply.status(404).send({ error: 'Payment request not found' });
      }

      const methods = await paymentProviderService.getAvailableMethods(
        paymentRequest.currency,
        paymentRequest.amount
      );

      return reply.send({
        methods: methods.map((m) => ({
          id: m,
          name: getMethodName(m),
          icon: getMethodIcon(m),
        })),
      });
    }
  );

  // Initiate payment for a request
  fastify.post<{
    Body: z.infer<typeof initiatePaymentSchema>;
  }>(
    '/payments/initiate',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const validated = initiatePaymentSchema.parse(request.body);
      const userId = (request as any).userId as number;

      const paymentRequest = await paymentRequestRepository.findById(validated.requestId);
      if (!paymentRequest) {
        return reply.status(404).send({ error: 'Payment request not found' });
      }

      // Check if user is a participant
      const isParticipant = paymentRequest.participants?.some(
        (p: any) => p.user_id === userId
      );
      if (!isParticipant && paymentRequest.requester_id !== userId) {
        return reply.status(403).send({ error: 'Not authorized to pay this request' });
      }

      // Check if already paid
      if (paymentRequest.status === 'paid') {
        return reply.status(400).send({ error: 'Request already paid' });
      }

      const baseUrl = process.env.APP_URL || 'https://pagami.aw';
      const apiUrl = process.env.API_URL || 'https://api.pagami.aw';

      try {
        const payment = await paymentProviderService.createPayment({
          amount: paymentRequest.amount,
          currency: paymentRequest.currency,
          description: paymentRequest.description || `Payment to ${paymentRequest.requester?.name || 'User'}`,
          method: validated.method as PaymentMethod,
          redirectUrl: `${baseUrl}/payment/complete?request=${validated.requestId}`,
          webhookUrl: `${apiUrl}/payments/webhook`,
          metadata: {
            requestId: validated.requestId,
            payerId: userId.toString(),
          },
        });

        // Store payment ID on the request
        await paymentRequestRepository.updatePaymentId(validated.requestId, payment.id);

        return reply.send({
          paymentId: payment.id,
          checkoutUrl: payment.checkoutUrl,
          status: payment.status,
          expiresAt: payment.expiresAt?.toISOString(),
        });
      } catch (error: any) {
        fastify.log.error('Payment initiation failed:', error);
        return reply.status(500).send({ error: error.message || 'Payment initiation failed' });
      }
    }
  );

  // Get payment status
  fastify.get<{
    Params: { paymentId: string };
  }>(
    '/payments/:paymentId/status',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const { paymentId } = request.params;

      try {
        const payment = await paymentProviderService.getPayment(paymentId);

        return reply.send({
          id: payment.id,
          status: payment.status,
          amount: payment.amount,
          currency: payment.currency,
          paidAt: payment.paidAt?.toISOString(),
        });
      } catch (error: any) {
        return reply.status(500).send({ error: error.message });
      }
    }
  );

  // Payment webhook (called by payment provider)
  fastify.post<{
    Body: z.infer<typeof webhookSchema>;
  }>(
    '/payments/webhook',
    async (request, reply) => {
      const { id: paymentId } = request.body;

      try {
        const payment = await paymentProviderService.getPayment(paymentId);

        if (payment.status === 'paid' && payment.metadata?.requestId) {
          // Update payment request status
          await paymentRequestRepository.updateStatus(
            payment.metadata.requestId,
            'paid'
          );

          // Record payment event
          await paymentRequestRepository.recordPaymentEvent({
            requestId: payment.metadata.requestId,
            eventType: 'paid',
            paymentProvider: payment.provider,
            paymentId: payment.id,
            amount: payment.amount,
            currency: payment.currency,
            paidAt: payment.paidAt || new Date(),
          });

          fastify.log.info(`Payment ${paymentId} completed for request ${payment.metadata.requestId}`);
        }

        return reply.status(200).send({ received: true });
      } catch (error: any) {
        fastify.log.error('Webhook processing failed:', error);
        return reply.status(500).send({ error: 'Webhook processing failed' });
      }
    }
  );

  // Request refund
  fastify.post<{
    Params: { paymentId: string };
    Body: { amount?: number; reason?: string };
  }>(
    '/payments/:paymentId/refund',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const { paymentId } = request.params;
      const { amount, reason } = request.body;
      const userId = (request as any).userId as number;

      try {
        // Get payment to verify ownership
        const payment = await paymentProviderService.getPayment(paymentId);
        
        if (payment.metadata?.requestId) {
          const paymentRequest = await paymentRequestRepository.findById(payment.metadata.requestId);
          
          // Only requester can initiate refund
          if (paymentRequest?.requester_id !== userId) {
            return reply.status(403).send({ error: 'Only the requester can initiate a refund' });
          }
        }

        const refund = await paymentProviderService.createRefund({
          paymentId,
          amount,
          reason,
        });

        return reply.send({
          refundId: refund.id,
          status: refund.status,
          amount: refund.amount,
          currency: refund.currency,
        });
      } catch (error: any) {
        return reply.status(500).send({ error: error.message });
      }
    }
  );
}

function getMethodName(method: PaymentMethod): string {
  const names: Record<PaymentMethod, string> = {
    ideal: 'iDEAL',
    banktransfer: 'Bank Transfer',
    creditcard: 'Credit Card',
    paypal: 'PayPal',
    applepay: 'Apple Pay',
    googlepay: 'Google Pay',
  };
  return names[method] || method;
}

function getMethodIcon(method: PaymentMethod): string {
  const icons: Record<PaymentMethod, string> = {
    ideal: 'ideal',
    banktransfer: 'bank',
    creditcard: 'credit-card',
    paypal: 'paypal',
    applepay: 'apple',
    googlepay: 'google',
  };
  return icons[method] || 'payment';
}
