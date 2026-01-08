import { describe, it, expect, beforeEach } from 'vitest';
import ChatService from '../../src/services/chatService';

console.log('Starting test suite...');

describe('Chat Service', () => {
  let service: ChatService;
  const userId = 1;
  const userName = 'Test User';
  const recipientId = 2;
  const recipientName = 'Recipient User';

  beforeEach(() => {
    service = new ChatService();
  });

  describe('Thread Creation', () => {
    it('should create a thread with participants', () => {
      const thread = service.createThread({
        requestId: 100,
        title: 'Payment Request #100',
        creatorId: userId,
        creatorName: userName,
        participantIds: [recipientId],
        participantNames: [recipientName],
      });

      expect(thread.id).toBeDefined();
      expect(thread.requestId).toBe(100);
      expect(thread.title).toBe('Payment Request #100');
      expect(thread.participants).toHaveLength(2);
      expect(thread.status).toBe('active');
      expect(thread.messageCount).toBe(1); // System message
    });

    it('should assign correct roles to participants', () => {
      const thread = service.createThread({
        requestId: 100,
        title: 'Test',
        creatorId: userId,
        creatorName: userName,
        participantIds: [recipientId],
        participantNames: [recipientName],
      });

      const owner = thread.participants.find((p) => p.userId === userId);
      const recipient = thread.participants.find((p) => p.userId === recipientId);

      expect(owner?.role).toBe('owner');
      expect(recipient?.role).toBe('recipient');
    });

    it('should initialize unread counts', () => {
      const thread = service.createThread({
        requestId: 100,
        title: 'Test',
        creatorId: userId,
        creatorName: userName,
        participantIds: [recipientId],
        participantNames: [recipientName],
      });

      // System message (from senderId 0) creates unread for all participants
      expect(thread.unreadCount.get(userId)).toBe(1);
      expect(thread.unreadCount.get(recipientId)).toBe(1);
    });

    it('should create system message on thread creation', () => {
      const thread = service.createThread({
        requestId: 100,
        title: 'Payment Request #100',
        creatorId: userId,
        creatorName: userName,
        participantIds: [recipientId],
        participantNames: [recipientName],
      });

      const messages = service.getMessages({ threadId: thread.id });
      expect(messages).toHaveLength(1);
      expect(messages[0].type).toBe('system');
      expect(messages[0].content).toContain('Chat created');
    });
  });

  describe('Thread Retrieval', () => {
    it('should get thread by ID', () => {
      const thread = service.createThread({
        requestId: 100,
        title: 'Test',
        creatorId: userId,
        creatorName: userName,
        participantIds: [],
        participantNames: [],
      });

      const retrieved = service.getThread(thread.id);
      expect(retrieved).toEqual(thread);
    });

    it('should get thread by request ID', () => {
      service.createThread({
        requestId: 100,
        title: 'Test',
        creatorId: userId,
        creatorName: userName,
        participantIds: [],
        participantNames: [],
      });

      const retrieved = service.getThreadByRequestId(100);
      expect(retrieved).toBeDefined();
      expect(retrieved?.requestId).toBe(100);
    });

    it('should return undefined for non-existent thread', () => {
      expect(service.getThread('non_existent')).toBeUndefined();
      expect(service.getThreadByRequestId(9999)).toBeUndefined();
    });

    it('should get threads for user with filters', () => {
      service.createThread({
        requestId: 100,
        title: 'Test 1',
        creatorId: userId,
        creatorName: userName,
        participantIds: [],
        participantNames: [],
      });

      service.createThread({
        requestId: 101,
        title: 'Test 2',
        creatorId: userId,
        creatorName: userName,
        participantIds: [],
        participantNames: [],
      });

      const threads = service.getThreadsForUser({ userId });
      expect(threads).toHaveLength(2);
    });

    it('should filter threads by status', () => {
      const thread = service.createThread({
        requestId: 100,
        title: 'Test',
        creatorId: userId,
        creatorName: userName,
        participantIds: [],
        participantNames: [],
      });

      service.updateThreadStatus(thread.id, 'archived');

      const active = service.getThreadsForUser({ userId, status: 'active' });
      const archived = service.getThreadsForUser({ userId, status: 'archived' });

      expect(active).toHaveLength(0);
      expect(archived).toHaveLength(1);
    });
  });

  describe('Message Sending', () => {
    let threadId: string;

    beforeEach(() => {
      const thread = service.createThread({
        requestId: 100,
        title: 'Test',
        creatorId: userId,
        creatorName: userName,
        participantIds: [recipientId],
        participantNames: [recipientName],
      });
      threadId = thread.id;
    });

    it('should send a text message', () => {
      const message = service.sendMessage({
        threadId,
        senderId: userId,
        senderName: userName,
        type: 'text',
        content: 'Hello, world!',
      });

      expect(message.id).toBeDefined();
      expect(message.content).toBe('Hello, world!');
      expect(message.type).toBe('text');
      expect(message.status).toBe('sent');
    });

    it('should send a message with metadata', () => {
      const message = service.sendMessage({
        threadId,
        senderId: userId,
        senderName: userName,
        type: 'file',
        content: 'receipt.pdf',
        metadata: {
          fileName: 'receipt.pdf',
          fileSize: 1024,
          mimeType: 'application/pdf',
        },
      });

      expect(message.metadata?.fileName).toBe('receipt.pdf');
      expect(message.metadata?.fileSize).toBe(1024);
    });

    it('should support reply to message', () => {
      const original = service.sendMessage({
        threadId,
        senderId: userId,
        senderName: userName,
        type: 'text',
        content: 'Original message',
      });

      const reply = service.sendMessage({
        threadId,
        senderId: recipientId,
        senderName: recipientName,
        type: 'text',
        content: 'Reply',
        replyToId: original.id,
      });

      expect(reply.replyToId).toBe(original.id);
    });

    it('should update thread on message send', () => {
      service.sendMessage({
        threadId,
        senderId: userId,
        senderName: userName,
        type: 'text',
        content: 'Hello!',
      });

      const thread = service.getThread(threadId);
      expect(thread?.lastMessagePreview).toBe('Hello!');
      expect(thread?.messageCount).toBe(2); // System + text
    });

    it('should not send to locked thread', () => {
      service.updateThreadStatus(threadId, 'locked');

      expect(() => {
        service.sendMessage({
          threadId,
          senderId: userId,
          senderName: userName,
          type: 'text',
          content: 'Test',
        });
      }).toThrow('Thread is locked');
    });

    it('should increment unread for other participants', () => {
      service.sendMessage({
        threadId,
        senderId: userId,
        senderName: userName,
        type: 'text',
        content: 'Hello!',
      });

      const thread = service.getThread(threadId);
      // userId sent the message so it doesn't increment their unread
      // but system message at creation already set it to 1
      expect(thread?.unreadCount.get(userId)).toBe(1); // From system message
      expect(thread?.unreadCount.get(recipientId)).toBe(2); // System + user message
    });
  });

  describe('Message Retrieval', () => {
    let threadId: string;

    beforeEach(() => {
      const thread = service.createThread({
        requestId: 100,
        title: 'Test',
        creatorId: userId,
        creatorName: userName,
        participantIds: [],
        participantNames: [],
      });
      threadId = thread.id;

      // Add some messages
      for (let i = 0; i < 5; i++) {
        service.sendMessage({
          threadId,
          senderId: userId,
          senderName: userName,
          type: 'text',
          content: `Message ${i}`,
        });
      }
    });

    it('should get all messages from thread', () => {
      const messages = service.getMessages({ threadId });
      expect(messages.length).toBe(6); // 1 system + 5 text
    });

    it('should limit messages', () => {
      const messages = service.getMessages({ threadId, limit: 3 });
      expect(messages.length).toBe(3);
    });

    it('should filter by message type', () => {
      const messages = service.getMessages({ threadId, type: 'system' });
      expect(messages.length).toBe(1);
    });

    it('should get specific message by ID', () => {
      const sent = service.sendMessage({
        threadId,
        senderId: userId,
        senderName: userName,
        type: 'text',
        content: 'Specific',
      });

      const retrieved = service.getMessage(sent.id);
      expect(retrieved).toEqual(sent);
    });
  });

  describe('Message Editing', () => {
    let threadId: string;
    let messageId: string;

    beforeEach(() => {
      const thread = service.createThread({
        requestId: 100,
        title: 'Test',
        creatorId: userId,
        creatorName: userName,
        participantIds: [],
        participantNames: [],
      });
      threadId = thread.id;

      const message = service.sendMessage({
        threadId,
        senderId: userId,
        senderName: userName,
        type: 'text',
        content: 'Original',
      });
      messageId = message.id;
    });

    it('should edit a message', () => {
      const edited = service.editMessage(messageId, userId, 'Edited content');

      expect(edited?.content).toBe('Edited content');
      expect(edited?.isEdited).toBe(true);
      expect(edited?.editedAt).toBeDefined();
    });

    it('should not allow editing by other users', () => {
      expect(() => {
        service.editMessage(messageId, recipientId, 'Hacked!');
      }).toThrow('Only the sender can edit');
    });

    it('should not edit non-text messages', () => {
      const fileMsg = service.sendMessage({
        threadId,
        senderId: userId,
        senderName: userName,
        type: 'file',
        content: 'file.pdf',
      });

      expect(() => {
        service.editMessage(fileMsg.id, userId, 'new name');
      }).toThrow('Only text messages can be edited');
    });

    it('should return null for non-existent message', () => {
      expect(service.editMessage('fake_id', userId, 'test')).toBeNull();
    });
  });

  describe('Message Deletion', () => {
    let threadId: string;
    let messageId: string;

    beforeEach(() => {
      const thread = service.createThread({
        requestId: 100,
        title: 'Test',
        creatorId: userId,
        creatorName: userName,
        participantIds: [recipientId],
        participantNames: [recipientName],
      });
      threadId = thread.id;

      const message = service.sendMessage({
        threadId,
        senderId: userId,
        senderName: userName,
        type: 'text',
        content: 'To be deleted',
      });
      messageId = message.id;
    });

    it('should delete a message (soft delete)', () => {
      const deleted = service.deleteMessage(messageId, userId);

      expect(deleted).toBe(true);
      const message = service.getMessage(messageId);
      expect(message?.isDeleted).toBe(true);
      expect(message?.content).toBe('This message was deleted');
    });

    it('should allow thread owner to delete any message', () => {
      // Recipient sends a message
      const recipientMsg = service.sendMessage({
        threadId,
        senderId: recipientId,
        senderName: recipientName,
        type: 'text',
        content: 'Recipient message',
      });

      // Owner deletes it
      const deleted = service.deleteMessage(recipientMsg.id, userId);
      expect(deleted).toBe(true);
    });

    it('should not allow non-owner to delete others messages', () => {
      expect(() => {
        service.deleteMessage(messageId, recipientId);
      }).toThrow('Not authorized');
    });

    it('should exclude deleted messages from getMessages', () => {
      service.deleteMessage(messageId, userId);

      const messages = service.getMessages({ threadId, type: 'text' });
      expect(messages.length).toBe(0);
    });
  });

  describe('Reactions', () => {
    let messageId: string;

    beforeEach(() => {
      const thread = service.createThread({
        requestId: 100,
        title: 'Test',
        creatorId: userId,
        creatorName: userName,
        participantIds: [],
        participantNames: [],
      });

      const message = service.sendMessage({
        threadId: thread.id,
        senderId: userId,
        senderName: userName,
        type: 'text',
        content: 'React to this',
      });
      messageId = message.id;
    });

    it('should add a reaction', () => {
      const reaction = service.addReaction(messageId, userId, '👍');

      expect(reaction?.emoji).toBe('👍');
      expect(reaction?.userId).toBe(userId);

      const message = service.getMessage(messageId);
      expect(message?.reactions.get('👍')).toContain(userId);
    });

    it('should not duplicate reactions', () => {
      service.addReaction(messageId, userId, '👍');
      service.addReaction(messageId, userId, '👍');

      const message = service.getMessage(messageId);
      expect(message?.reactions.get('👍')?.length).toBe(1);
    });

    it('should support multiple reactions', () => {
      service.addReaction(messageId, userId, '👍');
      service.addReaction(messageId, recipientId, '👍');
      service.addReaction(messageId, userId, '❤️');

      const message = service.getMessage(messageId);
      expect(message?.reactions.get('👍')?.length).toBe(2);
      expect(message?.reactions.get('❤️')?.length).toBe(1);
    });

    it('should remove a reaction', () => {
      service.addReaction(messageId, userId, '👍');
      const removed = service.removeReaction(messageId, userId, '👍');

      expect(removed).toBe(true);
      const message = service.getMessage(messageId);
      expect(message?.reactions.has('👍')).toBe(false);
    });

    it('should return false when removing non-existent reaction', () => {
      expect(service.removeReaction(messageId, userId, '👍')).toBe(false);
    });
  });

  describe('Read Receipts', () => {
    let threadId: string;

    beforeEach(() => {
      const thread = service.createThread({
        requestId: 100,
        title: 'Test',
        creatorId: userId,
        creatorName: userName,
        participantIds: [recipientId],
        participantNames: [recipientName],
      });
      threadId = thread.id;

      // Owner sends messages
      for (let i = 0; i < 3; i++) {
        service.sendMessage({
          threadId,
          senderId: userId,
          senderName: userName,
          type: 'text',
          content: `Message ${i}`,
        });
      }
    });

    it('should mark messages as read', () => {
      const receipts = service.markAsRead(threadId, recipientId);

      expect(receipts.length).toBeGreaterThan(0);

      const thread = service.getThread(threadId);
      expect(thread?.unreadCount.get(recipientId)).toBe(0);
    });

    it('should update message status', () => {
      service.markAsRead(threadId, recipientId);

      const messages = service.getMessages({ threadId, type: 'text' });
      messages.forEach((m) => {
        expect(m.status).toBe('read');
      });
    });

    it('should update last seen timestamp', () => {
      service.markAsRead(threadId, recipientId);

      const thread = service.getThread(threadId);
      const participant = thread?.participants.find((p) => p.userId === recipientId);
      expect(participant?.lastSeenAt).toBeDefined();
    });
  });

  describe('Typing Indicators', () => {
    let threadId: string;

    beforeEach(() => {
      const thread = service.createThread({
        requestId: 100,
        title: 'Test',
        creatorId: userId,
        creatorName: userName,
        participantIds: [recipientId],
        participantNames: [recipientName],
      });
      threadId = thread.id;
    });

    it('should set typing status', () => {
      const indicator = service.setTypingStatus(threadId, userId, userName, true);

      expect(indicator.isTyping).toBe(true);
      expect(indicator.userId).toBe(userId);
    });

    it('should get typing indicators', () => {
      service.setTypingStatus(threadId, recipientId, recipientName, true);

      const indicators = service.getTypingIndicators(threadId);
      expect(indicators).toHaveLength(1);
      expect(indicators[0].userName).toBe(recipientName);
    });

    it('should exclude specific user', () => {
      service.setTypingStatus(threadId, userId, userName, true);
      service.setTypingStatus(threadId, recipientId, recipientName, true);

      const indicators = service.getTypingIndicators(threadId, userId);
      expect(indicators).toHaveLength(1);
      expect(indicators[0].userId).toBe(recipientId);
    });

    it('should clear typing on message send', () => {
      service.setTypingStatus(threadId, userId, userName, true);

      service.sendMessage({
        threadId,
        senderId: userId,
        senderName: userName,
        type: 'text',
        content: 'Hello',
      });

      const indicators = service.getTypingIndicators(threadId);
      expect(indicators.find((i) => i.userId === userId)).toBeUndefined();
    });
  });

  describe('Participant Management', () => {
    let threadId: string;

    beforeEach(() => {
      const thread = service.createThread({
        requestId: 100,
        title: 'Test',
        creatorId: userId,
        creatorName: userName,
        participantIds: [],
        participantNames: [],
      });
      threadId = thread.id;
    });

    it('should add a participant', () => {
      const added = service.addParticipant(threadId, recipientId, recipientName, 'viewer');

      expect(added).toBe(true);
      const thread = service.getThread(threadId);
      expect(thread?.participants).toHaveLength(2);
    });

    it('should not add duplicate participant', () => {
      service.addParticipant(threadId, recipientId, recipientName);
      const duplicate = service.addParticipant(threadId, recipientId, recipientName);

      expect(duplicate).toBe(false);
    });

    it('should set unread count for new participant', () => {
      // Send some messages first
      service.sendMessage({
        threadId,
        senderId: userId,
        senderName: userName,
        type: 'text',
        content: 'Hello',
      });

      service.addParticipant(threadId, recipientId, recipientName);

      const thread = service.getThread(threadId);
      // messageCount before add = 2 (system + text), then add creates system = 3
      // addParticipant sets unread = messageCount at time of add (before system msg)
      // then sendMessage for "joined" increments it
      expect(thread?.unreadCount.get(recipientId)).toBe(3);
    });

    it('should remove a participant', () => {
      service.addParticipant(threadId, recipientId, recipientName);
      const removed = service.removeParticipant(threadId, recipientId, userId);

      expect(removed).toBe(true);
      const thread = service.getThread(threadId);
      expect(thread?.participants).toHaveLength(1);
    });

    it('should allow user to leave', () => {
      service.addParticipant(threadId, recipientId, recipientName);
      const left = service.removeParticipant(threadId, recipientId, recipientId);

      expect(left).toBe(true);
    });

    it('should not allow non-owner to remove others', () => {
      service.addParticipant(threadId, recipientId, recipientName);
      const thirdUser = 3;
      service.addParticipant(threadId, thirdUser, 'Third User');

      expect(() => {
        service.removeParticipant(threadId, thirdUser, recipientId);
      }).toThrow('Only owner can remove');
    });
  });

  describe('Thread Status Management', () => {
    let threadId: string;

    beforeEach(() => {
      const thread = service.createThread({
        requestId: 100,
        title: 'Test',
        creatorId: userId,
        creatorName: userName,
        participantIds: [],
        participantNames: [],
      });
      threadId = thread.id;
    });

    it('should archive a thread', () => {
      const thread = service.updateThreadStatus(threadId, 'archived');

      expect(thread?.status).toBe('archived');
    });

    it('should lock a thread', () => {
      const thread = service.updateThreadStatus(threadId, 'locked');

      expect(thread?.status).toBe('locked');
    });

    it('should send system message on status change', () => {
      service.updateThreadStatus(threadId, 'locked');

      const messages = service.getMessages({ threadId, type: 'system' });
      const lockMessage = messages.find((m) => m.content.includes('locked'));
      expect(lockMessage).toBeDefined();
    });
  });

  describe('Notification Settings', () => {
    let threadId: string;

    beforeEach(() => {
      const thread = service.createThread({
        requestId: 100,
        title: 'Test',
        creatorId: userId,
        creatorName: userName,
        participantIds: [],
        participantNames: [],
      });
      threadId = thread.id;
    });

    it('should update notification settings', () => {
      const updated = service.updateNotificationSettings(threadId, userId, false);

      expect(updated).toBe(true);
      const thread = service.getThread(threadId);
      const participant = thread?.participants.find((p) => p.userId === userId);
      expect(participant?.notificationsEnabled).toBe(false);
    });

    it('should return false for non-participant', () => {
      const updated = service.updateNotificationSettings(threadId, 999, false);
      expect(updated).toBe(false);
    });
  });

  describe('Payment Updates', () => {
    let threadId: string;

    beforeEach(() => {
      const thread = service.createThread({
        requestId: 100,
        title: 'Test',
        creatorId: userId,
        creatorName: userName,
        participantIds: [],
        participantNames: [],
      });
      threadId = thread.id;
    });

    it('should send payment update message', () => {
      const message = service.sendPaymentUpdate(threadId, 'completed', 50.0, 'EUR');

      expect(message.type).toBe('payment_update');
      expect(message.metadata?.paymentStatus).toBe('completed');
      expect(message.metadata?.paymentAmount).toBe(50.0);
    });
  });

  describe('Message Search', () => {
    beforeEach(() => {
      const thread = service.createThread({
        requestId: 100,
        title: 'Test',
        creatorId: userId,
        creatorName: userName,
        participantIds: [],
        participantNames: [],
      });

      service.sendMessage({
        threadId: thread.id,
        senderId: userId,
        senderName: userName,
        type: 'text',
        content: 'Hello world',
      });

      service.sendMessage({
        threadId: thread.id,
        senderId: userId,
        senderName: userName,
        type: 'text',
        content: 'Goodbye world',
      });

      service.sendMessage({
        threadId: thread.id,
        senderId: userId,
        senderName: userName,
        type: 'text',
        content: 'Test message',
      });
    });

    it('should search messages by content', () => {
      const results = service.searchMessages(userId, 'world');
      expect(results).toHaveLength(2);
    });

    it('should be case insensitive', () => {
      const results = service.searchMessages(userId, 'HELLO');
      expect(results).toHaveLength(1);
    });

    it('should return empty for no matches', () => {
      const results = service.searchMessages(userId, 'xyz123');
      expect(results).toHaveLength(0);
    });
  });

  describe('Unread Summary', () => {
    it('should get unread summary', () => {
      const thread1 = service.createThread({
        requestId: 100,
        title: 'Test 1',
        creatorId: recipientId,
        creatorName: recipientName,
        participantIds: [userId],
        participantNames: [userName],
      });

      const thread2 = service.createThread({
        requestId: 101,
        title: 'Test 2',
        creatorId: recipientId,
        creatorName: recipientName,
        participantIds: [userId],
        participantNames: [userName],
      });

      // Send messages from recipient
      service.sendMessage({
        threadId: thread1.id,
        senderId: recipientId,
        senderName: recipientName,
        type: 'text',
        content: 'Hello',
      });

      const summary = service.getUnreadSummary(userId);
      expect(summary.totalUnread).toBeGreaterThan(0);
      expect(summary.threadCounts.size).toBeGreaterThan(0);
    });
  });

  describe('Thread Statistics', () => {
    let threadId: string;

    beforeEach(() => {
      const thread = service.createThread({
        requestId: 100,
        title: 'Test',
        creatorId: userId,
        creatorName: userName,
        participantIds: [recipientId],
        participantNames: [recipientName],
      });
      threadId = thread.id;

      for (let i = 0; i < 5; i++) {
        service.sendMessage({
          threadId,
          senderId: userId,
          senderName: userName,
          type: 'text',
          content: `Message ${i}`,
        });
      }

      service.sendMessage({
        threadId,
        senderId: recipientId,
        senderName: recipientName,
        type: 'text',
        content: 'Reply',
      });
    });

    it('should get thread statistics', () => {
      const stats = service.getThreadStats(threadId);

      expect(stats).toBeDefined();
      expect(stats?.messageCount).toBe(7); // 1 system + 5 + 1
      expect(stats?.participantCount).toBe(2);
      expect(stats?.messagesByType.get('text')).toBe(6);
      expect(stats?.mostActiveUser?.userId).toBe(userId);
    });

    it('should return null for non-existent thread', () => {
      expect(service.getThreadStats('fake')).toBeNull();
    });
  });

  describe('Message Pinning', () => {
    let threadId: string;
    let messageId: string;

    beforeEach(() => {
      const thread = service.createThread({
        requestId: 100,
        title: 'Test',
        creatorId: userId,
        creatorName: userName,
        participantIds: [],
        participantNames: [],
      });
      threadId = thread.id;

      const message = service.sendMessage({
        threadId,
        senderId: userId,
        senderName: userName,
        type: 'text',
        content: 'Important message',
      });
      messageId = message.id;
    });

    it('should pin a message', () => {
      const pinned = service.pinMessage(messageId, true);

      expect(pinned).toBeDefined();
      expect((pinned?.metadata as any)?.isPinned).toBe(true);
    });

    it('should unpin a message', () => {
      service.pinMessage(messageId, true);
      const unpinned = service.pinMessage(messageId, false);

      expect((unpinned?.metadata as any)?.isPinned).toBe(false);
    });

    it('should get pinned messages', () => {
      service.pinMessage(messageId, true);

      const pinned = service.getPinnedMessages(threadId);
      expect(pinned).toHaveLength(1);
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty thread', () => {
      const thread = service.createThread({
        requestId: 100,
        title: 'Test',
        creatorId: userId,
        creatorName: userName,
        participantIds: [],
        participantNames: [],
      });

      const stats = service.getThreadStats(thread.id);
      expect(stats?.messageCount).toBe(1); // Just system message
    });

    it('should handle thread with no messages after system', () => {
      const thread = service.createThread({
        requestId: 100,
        title: 'Test',
        creatorId: userId,
        creatorName: userName,
        participantIds: [],
        participantNames: [],
      });

      const messages = service.getMessages({ threadId: thread.id, type: 'text' });
      expect(messages).toHaveLength(0);
    });

    it('should clear all data', () => {
      service.createThread({
        requestId: 100,
        title: 'Test',
        creatorId: userId,
        creatorName: userName,
        participantIds: [],
        participantNames: [],
      });

      service.clear();

      expect(service.getThreadsForUser({ userId })).toHaveLength(0);
    });

    it('should handle message preview truncation', () => {
      const thread = service.createThread({
        requestId: 100,
        title: 'Test',
        creatorId: userId,
        creatorName: userName,
        participantIds: [],
        participantNames: [],
      });

      service.sendMessage({
        threadId: thread.id,
        senderId: userId,
        senderName: userName,
        type: 'text',
        content: 'A'.repeat(100),
      });

      const retrieved = service.getThread(thread.id);
      expect(retrieved?.lastMessagePreview?.length).toBeLessThanOrEqual(53); // 50 + "..."
    });
  });
});

console.log('Test suite completed.');
