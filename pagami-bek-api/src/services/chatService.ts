/**
 * Chat/Comments Service for Payment Requests
 * Enables real-time discussions and comments on payment requests
 */

export type MessageType = 'text' | 'image' | 'file' | 'system' | 'payment_update';
export type MessageStatus = 'sent' | 'delivered' | 'read';
export type ThreadStatus = 'active' | 'archived' | 'locked';
export type ParticipantRole = 'owner' | 'recipient' | 'viewer';

export interface ChatMessage {
  id: string;
  threadId: string;
  senderId: number;
  senderName: string;
  type: MessageType;
  content: string;
  metadata?: {
    fileName?: string;
    fileSize?: number;
    fileUrl?: string;
    imageUrl?: string;
    thumbnailUrl?: string;
    mimeType?: string;
    paymentStatus?: string;
    paymentAmount?: number;
  };
  replyToId?: string;
  status: MessageStatus;
  readBy: number[];
  reactions: Map<string, number[]>; // emoji -> userIds
  isEdited: boolean;
  editedAt?: Date;
  isDeleted: boolean;
  deletedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface ChatThread {
  id: string;
  requestId: number;
  title: string;
  participants: ThreadParticipant[];
  status: ThreadStatus;
  lastMessageAt: Date;
  lastMessagePreview?: string;
  unreadCount: Map<number, number>; // userId -> count
  messageCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ThreadParticipant {
  userId: number;
  userName: string;
  role: ParticipantRole;
  joinedAt: Date;
  lastSeenAt?: Date;
  isTyping: boolean;
  notificationsEnabled: boolean;
}

export interface SendMessageRequest {
  threadId: string;
  senderId: number;
  senderName: string;
  type: MessageType;
  content: string;
  metadata?: ChatMessage['metadata'];
  replyToId?: string;
}

export interface CreateThreadRequest {
  requestId: number;
  title: string;
  creatorId: number;
  creatorName: string;
  participantIds: number[];
  participantNames: string[];
}

export interface ThreadFilter {
  userId: number;
  status?: ThreadStatus;
  hasUnread?: boolean;
  requestId?: number;
}

export interface MessageFilter {
  threadId: string;
  beforeId?: string;
  afterId?: string;
  limit?: number;
  type?: MessageType;
  senderId?: number;
}

export interface TypingIndicator {
  threadId: string;
  userId: number;
  userName: string;
  isTyping: boolean;
  timestamp: Date;
}

export interface ReadReceipt {
  threadId: string;
  messageId: string;
  userId: number;
  readAt: Date;
}

export interface MessageReaction {
  messageId: string;
  userId: number;
  emoji: string;
  createdAt: Date;
}

class ChatService {
  private threads: Map<string, ChatThread> = new Map();
  private messages: Map<string, ChatMessage> = new Map();
  private typingIndicators: Map<string, TypingIndicator[]> = new Map();
  private threadIdCounter = 0;
  private messageIdCounter = 0;

  /**
   * Create a new chat thread for a payment request
   */
  createThread(request: CreateThreadRequest): ChatThread {
    const threadId = `thread_${++this.threadIdCounter}`;
    const now = new Date();

    const participants: ThreadParticipant[] = [
      {
        userId: request.creatorId,
        userName: request.creatorName,
        role: 'owner',
        joinedAt: now,
        isTyping: false,
        notificationsEnabled: true,
      },
      ...request.participantIds.map((userId, index) => ({
        userId,
        userName: request.participantNames[index] || `User ${userId}`,
        role: 'recipient' as ParticipantRole,
        joinedAt: now,
        isTyping: false,
        notificationsEnabled: true,
      })),
    ];

    const unreadCount = new Map<number, number>();
    participants.forEach((p) => unreadCount.set(p.userId, 0));

    const thread: ChatThread = {
      id: threadId,
      requestId: request.requestId,
      title: request.title,
      participants,
      status: 'active',
      lastMessageAt: now,
      unreadCount,
      messageCount: 0,
      createdAt: now,
      updatedAt: now,
    };

    this.threads.set(threadId, thread);

    // Create system message
    this.sendMessage({
      threadId,
      senderId: 0,
      senderName: 'System',
      type: 'system',
      content: `Chat created for payment request: ${request.title}`,
    });

    return thread;
  }

  /**
   * Get thread by ID
   */
  getThread(threadId: string): ChatThread | undefined {
    return this.threads.get(threadId);
  }

  /**
   * Get thread by request ID
   */
  getThreadByRequestId(requestId: number): ChatThread | undefined {
    for (const thread of this.threads.values()) {
      if (thread.requestId === requestId) {
        return thread;
      }
    }
    return undefined;
  }

  /**
   * Get threads for a user with optional filters
   */
  getThreadsForUser(filter: ThreadFilter): ChatThread[] {
    const threads: ChatThread[] = [];

    for (const thread of this.threads.values()) {
      const isParticipant = thread.participants.some((p) => p.userId === filter.userId);
      if (!isParticipant) continue;

      if (filter.status && thread.status !== filter.status) continue;
      if (filter.requestId && thread.requestId !== filter.requestId) continue;

      if (filter.hasUnread !== undefined) {
        const unread = thread.unreadCount.get(filter.userId) || 0;
        if (filter.hasUnread && unread === 0) continue;
        if (!filter.hasUnread && unread > 0) continue;
      }

      threads.push(thread);
    }

    return threads.sort((a, b) => b.lastMessageAt.getTime() - a.lastMessageAt.getTime());
  }

  /**
   * Send a message to a thread
   */
  sendMessage(request: SendMessageRequest): ChatMessage {
    const thread = this.threads.get(request.threadId);
    if (!thread) {
      throw new Error('Thread not found');
    }

    if (thread.status === 'locked') {
      throw new Error('Thread is locked');
    }

    const messageId = `msg_${++this.messageIdCounter}`;
    const now = new Date();

    const message: ChatMessage = {
      id: messageId,
      threadId: request.threadId,
      senderId: request.senderId,
      senderName: request.senderName,
      type: request.type,
      content: request.content,
      metadata: request.metadata,
      replyToId: request.replyToId,
      status: 'sent',
      readBy: [request.senderId],
      reactions: new Map(),
      isEdited: false,
      isDeleted: false,
      createdAt: now,
      updatedAt: now,
    };

    this.messages.set(messageId, message);

    // Update thread
    thread.lastMessageAt = now;
    thread.lastMessagePreview = this.getMessagePreview(message);
    thread.messageCount++;
    thread.updatedAt = now;

    // Increment unread count for all participants except sender
    thread.participants.forEach((p) => {
      if (p.userId !== request.senderId) {
        const current = thread.unreadCount.get(p.userId) || 0;
        thread.unreadCount.set(p.userId, current + 1);
      }
    });

    // Clear typing indicator for sender
    this.setTypingStatus(request.threadId, request.senderId, '', false);

    return message;
  }

  /**
   * Get messages from a thread with optional filters
   */
  getMessages(filter: MessageFilter): ChatMessage[] {
    const messages: ChatMessage[] = [];

    for (const message of this.messages.values()) {
      if (message.threadId !== filter.threadId) continue;
      if (message.isDeleted) continue;
      if (filter.type && message.type !== filter.type) continue;
      if (filter.senderId && message.senderId !== filter.senderId) continue;

      if (filter.beforeId) {
        const beforeMsg = this.messages.get(filter.beforeId);
        if (beforeMsg && message.createdAt >= beforeMsg.createdAt) continue;
      }

      if (filter.afterId) {
        const afterMsg = this.messages.get(filter.afterId);
        if (afterMsg && message.createdAt <= afterMsg.createdAt) continue;
      }

      messages.push(message);
    }

    messages.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

    if (filter.limit) {
      return messages.slice(-filter.limit);
    }

    return messages;
  }

  /**
   * Get a specific message by ID
   */
  getMessage(messageId: string): ChatMessage | undefined {
    return this.messages.get(messageId);
  }

  /**
   * Edit a message
   */
  editMessage(messageId: string, userId: number, newContent: string): ChatMessage | null {
    const message = this.messages.get(messageId);
    if (!message) return null;

    if (message.senderId !== userId) {
      throw new Error('Only the sender can edit the message');
    }

    if (message.type !== 'text') {
      throw new Error('Only text messages can be edited');
    }

    const now = new Date();
    message.content = newContent;
    message.isEdited = true;
    message.editedAt = now;
    message.updatedAt = now;

    return message;
  }

  /**
   * Delete a message (soft delete)
   */
  deleteMessage(messageId: string, userId: number): boolean {
    const message = this.messages.get(messageId);
    if (!message) return false;

    // Allow sender or thread owner to delete
    const thread = this.threads.get(message.threadId);
    const isOwner = thread?.participants.some((p) => p.userId === userId && p.role === 'owner');

    if (message.senderId !== userId && !isOwner) {
      throw new Error('Not authorized to delete this message');
    }

    message.isDeleted = true;
    message.deletedAt = new Date();
    message.content = 'This message was deleted';
    message.updatedAt = new Date();

    return true;
  }

  /**
   * Add a reaction to a message
   */
  addReaction(messageId: string, userId: number, emoji: string): MessageReaction | null {
    const message = this.messages.get(messageId);
    if (!message) return null;

    const userIds = message.reactions.get(emoji) || [];
    if (!userIds.includes(userId)) {
      userIds.push(userId);
      message.reactions.set(emoji, userIds);
    }

    return {
      messageId,
      userId,
      emoji,
      createdAt: new Date(),
    };
  }

  /**
   * Remove a reaction from a message
   */
  removeReaction(messageId: string, userId: number, emoji: string): boolean {
    const message = this.messages.get(messageId);
    if (!message) return false;

    const userIds = message.reactions.get(emoji);
    if (!userIds) return false;

    const index = userIds.indexOf(userId);
    if (index === -1) return false;

    userIds.splice(index, 1);
    if (userIds.length === 0) {
      message.reactions.delete(emoji);
    } else {
      message.reactions.set(emoji, userIds);
    }

    return true;
  }

  /**
   * Mark messages as read for a user
   */
  markAsRead(threadId: string, userId: number, upToMessageId?: string): ReadReceipt[] {
    const thread = this.threads.get(threadId);
    if (!thread) return [];

    const receipts: ReadReceipt[] = [];
    const now = new Date();

    for (const message of this.messages.values()) {
      if (message.threadId !== threadId) continue;
      if (message.readBy.includes(userId)) continue;

      if (upToMessageId) {
        const upToMsg = this.messages.get(upToMessageId);
        if (upToMsg && message.createdAt > upToMsg.createdAt) continue;
      }

      message.readBy.push(userId);

      // Update status
      const allParticipants = thread.participants.map((p) => p.userId);
      const allRead = allParticipants.every((pId) => message.readBy.includes(pId) || pId === message.senderId);
      message.status = allRead ? 'read' : 'delivered';

      receipts.push({
        threadId,
        messageId: message.id,
        userId,
        readAt: now,
      });
    }

    // Reset unread count
    thread.unreadCount.set(userId, 0);

    // Update last seen
    const participant = thread.participants.find((p) => p.userId === userId);
    if (participant) {
      participant.lastSeenAt = now;
    }

    return receipts;
  }

  /**
   * Set typing status for a user
   */
  setTypingStatus(threadId: string, userId: number, userName: string, isTyping: boolean): TypingIndicator {
    const indicator: TypingIndicator = {
      threadId,
      userId,
      userName,
      isTyping,
      timestamp: new Date(),
    };

    const indicators = this.typingIndicators.get(threadId) || [];
    const existingIndex = indicators.findIndex((i) => i.userId === userId);

    if (isTyping) {
      if (existingIndex >= 0) {
        indicators[existingIndex] = indicator;
      } else {
        indicators.push(indicator);
      }
    } else if (existingIndex >= 0) {
      indicators.splice(existingIndex, 1);
    }

    this.typingIndicators.set(threadId, indicators);

    // Update thread participant
    const thread = this.threads.get(threadId);
    if (thread) {
      const participant = thread.participants.find((p) => p.userId === userId);
      if (participant) {
        participant.isTyping = isTyping;
      }
    }

    return indicator;
  }

  /**
   * Get typing indicators for a thread
   */
  getTypingIndicators(threadId: string, excludeUserId?: number): TypingIndicator[] {
    const indicators = this.typingIndicators.get(threadId) || [];
    const now = Date.now();
    const timeout = 10000; // 10 seconds

    // Filter out stale indicators
    return indicators.filter((i) => {
      if (excludeUserId && i.userId === excludeUserId) return false;
      if (now - i.timestamp.getTime() > timeout) return false;
      return i.isTyping;
    });
  }

  /**
   * Add a participant to a thread
   */
  addParticipant(threadId: string, userId: number, userName: string, role: ParticipantRole = 'viewer'): boolean {
    const thread = this.threads.get(threadId);
    if (!thread) return false;

    const existing = thread.participants.find((p) => p.userId === userId);
    if (existing) return false;

    thread.participants.push({
      userId,
      userName,
      role,
      joinedAt: new Date(),
      isTyping: false,
      notificationsEnabled: true,
    });

    thread.unreadCount.set(userId, thread.messageCount);

    // Send system message
    this.sendMessage({
      threadId,
      senderId: 0,
      senderName: 'System',
      type: 'system',
      content: `${userName} joined the chat`,
    });

    return true;
  }

  /**
   * Remove a participant from a thread
   */
  removeParticipant(threadId: string, userId: number, removedBy: number): boolean {
    const thread = this.threads.get(threadId);
    if (!thread) return false;

    const index = thread.participants.findIndex((p) => p.userId === userId);
    if (index === -1) return false;

    const participant = thread.participants[index];

    // Only owner can remove others, anyone can leave
    if (userId !== removedBy) {
      const remover = thread.participants.find((p) => p.userId === removedBy);
      if (!remover || remover.role !== 'owner') {
        throw new Error('Only owner can remove participants');
      }
    }

    thread.participants.splice(index, 1);
    thread.unreadCount.delete(userId);

    // Send system message
    this.sendMessage({
      threadId,
      senderId: 0,
      senderName: 'System',
      type: 'system',
      content: userId === removedBy ? `${participant.userName} left the chat` : `${participant.userName} was removed from the chat`,
    });

    return true;
  }

  /**
   * Update thread status
   */
  updateThreadStatus(threadId: string, status: ThreadStatus): ChatThread | null {
    const thread = this.threads.get(threadId);
    if (!thread) return null;

    const previousStatus = thread.status;
    thread.status = status;
    thread.updatedAt = new Date();

    // Only send system message if not locking (can't send to locked thread)
    if (status === 'archived') {
      this.sendMessage({
        threadId,
        senderId: 0,
        senderName: 'System',
        type: 'system',
        content: 'Chat has been archived',
      });
    } else if (status === 'locked') {
      // For locked status, we add the message directly without sendMessage
      const messageId = `msg_${++this.messageIdCounter}`;
      const now = new Date();
      const message: ChatMessage = {
        id: messageId,
        threadId,
        senderId: 0,
        senderName: 'System',
        type: 'system',
        content: 'Chat has been locked',
        status: 'sent',
        readBy: [],
        reactions: new Map(),
        isEdited: false,
        isDeleted: false,
        createdAt: now,
        updatedAt: now,
      };
      this.messages.set(messageId, message);
      thread.lastMessageAt = now;
      thread.lastMessagePreview = message.content;
      thread.messageCount++;
    }

    return thread;
  }

  /**
   * Update notification settings for a participant
   */
  updateNotificationSettings(threadId: string, userId: number, enabled: boolean): boolean {
    const thread = this.threads.get(threadId);
    if (!thread) return false;

    const participant = thread.participants.find((p) => p.userId === userId);
    if (!participant) return false;

    participant.notificationsEnabled = enabled;
    return true;
  }

  /**
   * Send a payment update message
   */
  sendPaymentUpdate(threadId: string, status: string, amount: number, currency: string = 'EUR'): ChatMessage {
    return this.sendMessage({
      threadId,
      senderId: 0,
      senderName: 'System',
      type: 'payment_update',
      content: `Payment status updated: ${status}`,
      metadata: {
        paymentStatus: status,
        paymentAmount: amount,
      },
    });
  }

  /**
   * Search messages across all threads for a user
   */
  searchMessages(userId: number, query: string): ChatMessage[] {
    const userThreads = this.getThreadsForUser({ userId });
    const threadIds = new Set(userThreads.map((t) => t.id));
    const results: ChatMessage[] = [];
    const lowerQuery = query.toLowerCase();

    for (const message of this.messages.values()) {
      if (!threadIds.has(message.threadId)) continue;
      if (message.isDeleted) continue;
      if (message.type !== 'text') continue;

      if (message.content.toLowerCase().includes(lowerQuery)) {
        results.push(message);
      }
    }

    return results.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  /**
   * Get unread count summary for a user
   */
  getUnreadSummary(userId: number): { totalUnread: number; threadCounts: Map<string, number> } {
    let totalUnread = 0;
    const threadCounts = new Map<string, number>();

    for (const thread of this.threads.values()) {
      const isParticipant = thread.participants.some((p) => p.userId === userId);
      if (!isParticipant) continue;

      const count = thread.unreadCount.get(userId) || 0;
      if (count > 0) {
        totalUnread += count;
        threadCounts.set(thread.id, count);
      }
    }

    return { totalUnread, threadCounts };
  }

  /**
   * Get message preview text
   */
  private getMessagePreview(message: ChatMessage): string {
    switch (message.type) {
      case 'image':
        return '📷 Image';
      case 'file':
        return `📎 ${message.metadata?.fileName || 'File'}`;
      case 'system':
        return message.content;
      case 'payment_update':
        return `💰 ${message.content}`;
      default:
        return message.content.length > 50 ? `${message.content.substring(0, 50)}...` : message.content;
    }
  }

  /**
   * Get thread statistics
   */
  getThreadStats(threadId: string): {
    messageCount: number;
    participantCount: number;
    durationDays: number;
    messagesByType: Map<MessageType, number>;
    mostActiveUser: { userId: number; messageCount: number } | null;
  } | null {
    const thread = this.threads.get(threadId);
    if (!thread) return null;

    const messagesByType = new Map<MessageType, number>();
    const userMessageCounts = new Map<number, number>();

    for (const message of this.messages.values()) {
      if (message.threadId !== threadId) continue;
      if (message.isDeleted) continue;

      const typeCount = messagesByType.get(message.type) || 0;
      messagesByType.set(message.type, typeCount + 1);

      if (message.senderId !== 0) {
        const userCount = userMessageCounts.get(message.senderId) || 0;
        userMessageCounts.set(message.senderId, userCount + 1);
      }
    }

    let mostActiveUser: { userId: number; messageCount: number } | null = null;
    let maxCount = 0;
    for (const [userId, count] of userMessageCounts) {
      if (count > maxCount) {
        maxCount = count;
        mostActiveUser = { userId, messageCount: count };
      }
    }

    const durationMs = Date.now() - thread.createdAt.getTime();
    const durationDays = Math.ceil(durationMs / (1000 * 60 * 60 * 24));

    return {
      messageCount: thread.messageCount,
      participantCount: thread.participants.length,
      durationDays,
      messagesByType,
      mostActiveUser,
    };
  }

  /**
   * Pin/unpin a message
   */
  pinMessage(messageId: string, isPinned: boolean): ChatMessage | null {
    const message = this.messages.get(messageId);
    if (!message) return null;

    if (!message.metadata) {
      message.metadata = {};
    }
    (message.metadata as any).isPinned = isPinned;
    message.updatedAt = new Date();

    return message;
  }

  /**
   * Get pinned messages in a thread
   */
  getPinnedMessages(threadId: string): ChatMessage[] {
    const pinned: ChatMessage[] = [];

    for (const message of this.messages.values()) {
      if (message.threadId !== threadId) continue;
      if (message.isDeleted) continue;
      if ((message.metadata as any)?.isPinned) {
        pinned.push(message);
      }
    }

    return pinned.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  }

  /**
   * Clear all data (for testing)
   */
  clear(): void {
    this.threads.clear();
    this.messages.clear();
    this.typingIndicators.clear();
    this.threadIdCounter = 0;
    this.messageIdCounter = 0;
  }
}

export const chatService = new ChatService();
export default ChatService;
