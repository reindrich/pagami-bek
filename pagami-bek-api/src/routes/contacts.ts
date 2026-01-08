import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import contactRepository from '../repositories/contactRepository';
import userRepository from '../repositories/userRepository';
import { verifyAccessToken } from '../services/tokenService';
import phoneValidation from '../utils/phoneValidation';

interface AuthenticatedRequest extends FastifyRequest {
  userId?: string;
}

// Auth middleware
async function authenticate(request: AuthenticatedRequest, reply: FastifyReply) {
  const authHeader = request.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return reply.status(401).send({ error: 'Unauthorized' });
  }
  
  const token = authHeader.substring(7);
  const payload = verifyAccessToken(token);
  
  if (!payload) {
    return reply.status(401).send({ error: 'Invalid or expired token' });
  }
  
  // Verify user exists
  const user = await userRepository.findUserById(payload.userId);
  if (!user) {
    return reply.status(401).send({ error: 'User not found' });
  }
  
  request.userId = payload.userId;
}

export async function contactRoutes(app: FastifyInstance) {
  // GET /contacts - List contacts
  app.get('/contacts', {
    preHandler: authenticate,
  }, async (request: AuthenticatedRequest, reply) => {
    const { favorites, limit = '50', offset = '0' } = request.query as any;

    const result = await contactRepository.findByUser(request.userId!, {
      favoritesOnly: favorites === 'true',
      limit: Math.min(parseInt(limit), 100),
      offset: parseInt(offset),
    });

    return {
      contacts: result.contacts,
      pagination: {
        total: result.total,
        limit: parseInt(limit),
        offset: parseInt(offset),
        hasMore: parseInt(offset) + result.contacts.length < result.total,
      },
    };
  });

  // GET /contacts/frequent - Get frequently paid contacts
  app.get('/contacts/frequent', {
    preHandler: authenticate,
  }, async (request: AuthenticatedRequest, reply) => {
    const { limit = '5' } = request.query as any;

    const contacts = await contactRepository.findFrequent(
      request.userId!,
      Math.min(parseInt(limit), 20)
    );

    return { contacts };
  });

  // GET /contacts/search - Search contacts
  app.get('/contacts/search', {
    preHandler: authenticate,
  }, async (request: AuthenticatedRequest, reply) => {
    const { q, limit = '10' } = request.query as any;

    if (!q || q.length < 2) {
      return reply.status(400).send({ error: 'Search query must be at least 2 characters' });
    }

    const contacts = await contactRepository.search(
      request.userId!,
      q,
      Math.min(parseInt(limit), 20)
    );

    return { contacts };
  });

  // POST /contacts - Create contact
  app.post('/contacts', {
    preHandler: authenticate,
  }, async (request: AuthenticatedRequest, reply) => {
    const { phoneNumber, displayName, isFavorite } = request.body as any;

    // Validate phone number
    const validation = phoneValidation.validatePhoneNumber(phoneNumber);
    if (!validation.valid) {
      return reply.status(400).send({ error: validation.error });
    }

    // Check if it's the user's own number
    const user = await userRepository.findUserById(request.userId!);
    if (user && user.phoneNumber === validation.formatted) {
      return reply.status(400).send({ error: 'Cannot add yourself as a contact' });
    }

    const contact = await contactRepository.upsertContact({
      userId: request.userId!,
      phoneNumber: validation.formatted!,
      displayName,
      isFavorite,
    });

    // Check if contact is a registered user
    const contactUser = await userRepository.findByPhoneNumber(validation.formatted!);
    if (contactUser) {
      await contactRepository.linkToUser(contact.id, contactUser.id);
      contact.contactUserId = contactUser.id;
    }

    return reply.status(201).send(contact);
  });

  // POST /contacts/bulk - Bulk import contacts
  app.post('/contacts/bulk', {
    preHandler: authenticate,
  }, async (request: AuthenticatedRequest, reply) => {
    const { contacts } = request.body as { contacts: Array<{ phoneNumber: string; displayName?: string }> };

    if (!Array.isArray(contacts) || contacts.length === 0) {
      return reply.status(400).send({ error: 'Contacts array is required' });
    }

    if (contacts.length > 100) {
      return reply.status(400).send({ error: 'Maximum 100 contacts per import' });
    }

    // Validate and format phone numbers
    const user = await userRepository.findUserById(request.userId!);
    const validContacts = contacts
      .map(c => {
        const validation = phoneValidation.validatePhoneNumber(c.phoneNumber);
        if (validation.valid && validation.formatted !== user?.phoneNumber) {
          return { phoneNumber: validation.formatted!, displayName: c.displayName };
        }
        return null;
      })
      .filter((c): c is { phoneNumber: string; displayName?: string } => c !== null);

    const imported = await contactRepository.bulkCreate(request.userId!, validContacts);

    return {
      imported,
      total: contacts.length,
      skipped: contacts.length - imported,
    };
  });

  // GET /contacts/:id - Get contact details
  app.get('/contacts/:id', {
    preHandler: authenticate,
  }, async (request: AuthenticatedRequest, reply) => {
    const { id } = request.params as { id: string };

    const contact = await contactRepository.findById(id, request.userId!);

    if (!contact) {
      return reply.status(404).send({ error: 'Contact not found' });
    }

    return contact;
  });

  // PATCH /contacts/:id - Update contact
  app.patch('/contacts/:id', {
    preHandler: authenticate,
  }, async (request: AuthenticatedRequest, reply) => {
    const { id } = request.params as { id: string };
    const { displayName, isFavorite } = request.body as any;

    const contact = await contactRepository.update(id, request.userId!, {
      displayName,
      isFavorite,
    });

    if (!contact) {
      return reply.status(404).send({ error: 'Contact not found' });
    }

    return contact;
  });

  // POST /contacts/:id/favorite - Toggle favorite
  app.post('/contacts/:id/favorite', {
    preHandler: authenticate,
  }, async (request: AuthenticatedRequest, reply) => {
    const { id } = request.params as { id: string };

    const contact = await contactRepository.toggleFavorite(id, request.userId!);

    if (!contact) {
      return reply.status(404).send({ error: 'Contact not found' });
    }

    return contact;
  });

  // DELETE /contacts/:id - Delete contact
  app.delete('/contacts/:id', {
    preHandler: authenticate,
  }, async (request: AuthenticatedRequest, reply) => {
    const { id } = request.params as { id: string };

    const deleted = await contactRepository.remove(id, request.userId!);

    if (!deleted) {
      return reply.status(404).send({ error: 'Contact not found' });
    }

    return { success: true };
  });
}
