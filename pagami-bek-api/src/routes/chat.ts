import { Router, Request, Response } from 'express';
import { chatService } from '../services/chatService';

const router = Router();

/**
 * Create a new chat thread
 * POST /chat/threads
 */
router.post('/threads', (req: Request, res: Response) => {
  try {
    const { requestId, title, creatorId, creatorName, participantIds, participantNames } = req.body;

    if (!requestId || !title || !creatorId || !creatorName) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const thread = chatService.createThread({
      requestId,
      title,
      creatorId,
      creatorName,
      participantIds: participantIds || [],
      participantNames: participantNames || [],
    });

    res.status(201).json(thread);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get thread by ID
 * GET /chat/threads/:id
 */
router.get('/threads/:id', (req: Request, res: Response) => {
  const thread = chatService.getThread(req.params.id);
  if (!thread) {
    return res.status(404).json({ error: 'Thread not found' });
  }
  res.json(thread);
});

/**
 * Get thread by request ID
 * GET /chat/threads/request/:requestId
 */
router.get('/threads/request/:requestId', (req: Request, res: Response) => {
  const thread = chatService.getThreadByRequestId(parseInt(req.params.requestId));
  if (!thread) {
    return res.status(404).json({ error: 'Thread not found' });
  }
  res.json(thread);
});

/**
 * Get threads for a user
 * GET /chat/threads/user/:userId
 */
router.get('/threads/user/:userId', (req: Request, res: Response) => {
  const userId = parseInt(req.params.userId);
  const { status, hasUnread, requestId } = req.query;

  const threads = chatService.getThreadsForUser({
    userId,
    status: status as any,
    hasUnread: hasUnread === 'true' ? true : hasUnread === 'false' ? false : undefined,
    requestId: requestId ? parseInt(requestId as string) : undefined,
  });

  res.json(threads);
});

/**
 * Update thread status
 * PUT /chat/threads/:id/status
 */
router.put('/threads/:id/status', (req: Request, res: Response) => {
  const { status } = req.body;

  if (!['active', 'archived', 'locked'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }

  const thread = chatService.updateThreadStatus(req.params.id, status);
  if (!thread) {
    return res.status(404).json({ error: 'Thread not found' });
  }

  res.json(thread);
});

/**
 * Get thread statistics
 * GET /chat/threads/:id/stats
 */
router.get('/threads/:id/stats', (req: Request, res: Response) => {
  const stats = chatService.getThreadStats(req.params.id);
  if (!stats) {
    return res.status(404).json({ error: 'Thread not found' });
  }

  // Convert Maps to objects for JSON
  res.json({
    ...stats,
    messagesByType: Object.fromEntries(stats.messagesByType),
  });
});

/**
 * Send a message
 * POST /chat/messages
 */
router.post('/messages', (req: Request, res: Response) => {
  try {
    const { threadId, senderId, senderName, type, content, metadata, replyToId } = req.body;

    if (!threadId || !senderId || !senderName || !content) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const message = chatService.sendMessage({
      threadId,
      senderId,
      senderName,
      type: type || 'text',
      content,
      metadata,
      replyToId,
    });

    res.status(201).json(message);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * Get messages from a thread
 * GET /chat/threads/:threadId/messages
 */
router.get('/threads/:threadId/messages', (req: Request, res: Response) => {
  const { beforeId, afterId, limit, type, senderId } = req.query;

  const messages = chatService.getMessages({
    threadId: req.params.threadId,
    beforeId: beforeId as string,
    afterId: afterId as string,
    limit: limit ? parseInt(limit as string) : undefined,
    type: type as any,
    senderId: senderId ? parseInt(senderId as string) : undefined,
  });

  res.json(messages);
});

/**
 * Get a specific message
 * GET /chat/messages/:id
 */
router.get('/messages/:id', (req: Request, res: Response) => {
  const message = chatService.getMessage(req.params.id);
  if (!message) {
    return res.status(404).json({ error: 'Message not found' });
  }
  res.json(message);
});

/**
 * Edit a message
 * PUT /chat/messages/:id
 */
router.put('/messages/:id', (req: Request, res: Response) => {
  try {
    const { userId, content } = req.body;

    if (!userId || !content) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const message = chatService.editMessage(req.params.id, userId, content);
    if (!message) {
      return res.status(404).json({ error: 'Message not found' });
    }

    res.json(message);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * Delete a message
 * DELETE /chat/messages/:id
 */
router.delete('/messages/:id', (req: Request, res: Response) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ error: 'Missing userId' });
    }

    const deleted = chatService.deleteMessage(req.params.id, userId);
    if (!deleted) {
      return res.status(404).json({ error: 'Message not found' });
    }

    res.json({ success: true });
  } catch (error: any) {
    res.status(403).json({ error: error.message });
  }
});

/**
 * Add reaction to a message
 * POST /chat/messages/:id/reactions
 */
router.post('/messages/:id/reactions', (req: Request, res: Response) => {
  const { userId, emoji } = req.body;

  if (!userId || !emoji) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const reaction = chatService.addReaction(req.params.id, userId, emoji);
  if (!reaction) {
    return res.status(404).json({ error: 'Message not found' });
  }

  res.status(201).json(reaction);
});

/**
 * Remove reaction from a message
 * DELETE /chat/messages/:id/reactions
 */
router.delete('/messages/:id/reactions', (req: Request, res: Response) => {
  const { userId, emoji } = req.body;

  if (!userId || !emoji) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const removed = chatService.removeReaction(req.params.id, userId, emoji);
  res.json({ success: removed });
});

/**
 * Mark messages as read
 * POST /chat/threads/:threadId/read
 */
router.post('/threads/:threadId/read', (req: Request, res: Response) => {
  const { userId, upToMessageId } = req.body;

  if (!userId) {
    return res.status(400).json({ error: 'Missing userId' });
  }

  const receipts = chatService.markAsRead(req.params.threadId, userId, upToMessageId);
  res.json(receipts);
});

/**
 * Set typing status
 * POST /chat/threads/:threadId/typing
 */
router.post('/threads/:threadId/typing', (req: Request, res: Response) => {
  const { userId, userName, isTyping } = req.body;

  if (!userId) {
    return res.status(400).json({ error: 'Missing userId' });
  }

  const indicator = chatService.setTypingStatus(req.params.threadId, userId, userName || '', isTyping !== false);
  res.json(indicator);
});

/**
 * Get typing indicators
 * GET /chat/threads/:threadId/typing
 */
router.get('/threads/:threadId/typing', (req: Request, res: Response) => {
  const excludeUserId = req.query.excludeUserId ? parseInt(req.query.excludeUserId as string) : undefined;
  const indicators = chatService.getTypingIndicators(req.params.threadId, excludeUserId);
  res.json(indicators);
});

/**
 * Add participant to thread
 * POST /chat/threads/:threadId/participants
 */
router.post('/threads/:threadId/participants', (req: Request, res: Response) => {
  const { userId, userName, role } = req.body;

  if (!userId || !userName) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const added = chatService.addParticipant(req.params.threadId, userId, userName, role);
  if (!added) {
    return res.status(400).json({ error: 'Failed to add participant' });
  }

  res.status(201).json({ success: true });
});

/**
 * Remove participant from thread
 * DELETE /chat/threads/:threadId/participants/:userId
 */
router.delete('/threads/:threadId/participants/:userId', (req: Request, res: Response) => {
  try {
    const { removedBy } = req.body;

    if (!removedBy) {
      return res.status(400).json({ error: 'Missing removedBy' });
    }

    const removed = chatService.removeParticipant(req.params.threadId, parseInt(req.params.userId), removedBy);
    if (!removed) {
      return res.status(404).json({ error: 'Participant not found' });
    }

    res.json({ success: true });
  } catch (error: any) {
    res.status(403).json({ error: error.message });
  }
});

/**
 * Update notification settings
 * PUT /chat/threads/:threadId/notifications
 */
router.put('/threads/:threadId/notifications', (req: Request, res: Response) => {
  const { userId, enabled } = req.body;

  if (!userId || enabled === undefined) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const updated = chatService.updateNotificationSettings(req.params.threadId, userId, enabled);
  if (!updated) {
    return res.status(404).json({ error: 'Thread or participant not found' });
  }

  res.json({ success: true });
});

/**
 * Send payment update
 * POST /chat/threads/:threadId/payment-update
 */
router.post('/threads/:threadId/payment-update', (req: Request, res: Response) => {
  const { status, amount, currency } = req.body;

  if (!status || !amount) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    const message = chatService.sendPaymentUpdate(req.params.threadId, status, amount, currency);
    res.status(201).json(message);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * Search messages
 * GET /chat/search
 */
router.get('/search', (req: Request, res: Response) => {
  const { userId, query } = req.query;

  if (!userId || !query) {
    return res.status(400).json({ error: 'Missing required parameters' });
  }

  const messages = chatService.searchMessages(parseInt(userId as string), query as string);
  res.json(messages);
});

/**
 * Get unread summary
 * GET /chat/unread/:userId
 */
router.get('/unread/:userId', (req: Request, res: Response) => {
  const summary = chatService.getUnreadSummary(parseInt(req.params.userId));
  res.json({
    totalUnread: summary.totalUnread,
    threadCounts: Object.fromEntries(summary.threadCounts),
  });
});

/**
 * Pin/unpin a message
 * PUT /chat/messages/:id/pin
 */
router.put('/messages/:id/pin', (req: Request, res: Response) => {
  const { isPinned } = req.body;

  const message = chatService.pinMessage(req.params.id, isPinned !== false);
  if (!message) {
    return res.status(404).json({ error: 'Message not found' });
  }

  res.json(message);
});

/**
 * Get pinned messages
 * GET /chat/threads/:threadId/pinned
 */
router.get('/threads/:threadId/pinned', (req: Request, res: Response) => {
  const messages = chatService.getPinnedMessages(req.params.threadId);
  res.json(messages);
});

export default router;
