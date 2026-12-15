import { PrismaClient, Prisma } from '@prisma/client';
import { Notification } from '../../domain/models/notification';
import {
  NotificationRepositoryPort,
  CreateNotificationInput,
  FindAllNotificationsOptions,
} from '../../domain/ports/notification-repository.port';
import {
  notificationSelectPayload,
  toNotification,
} from '../mappers/notification.mapper';
import { handlePrismaError } from './prisma-error.handler';

export class NotificationRepository implements NotificationRepositoryPort {
  // Standard PrismaClient injection to interact with the database
  constructor(private readonly prisma: PrismaClient) {}

  // Centralized selection payload to define which fields to retrieve from the database
  private readonly notificationSelect = notificationSelectPayload;

  // Centralized wrapper to execute queries and intercept Prisma exceptions
  private async run<T>(fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (error) {
      // Translate technical Prisma errors into understandable domain errors
      handlePrismaError(error, 'Notification');
    }
  }

  // Find a single notification by its unique ID
  async findById(id: string): Promise<Notification | null> {
    return this.run(async () => {
      const raw = await this.prisma.notification.findUnique({
        where: { id },
        select: this.notificationSelect,
      });
      // If the raw row is found, convert it to a domain object, otherwise return null
      return raw ? toNotification(raw) : null;
    });
  }

  // Retrieve a paginated list of a user's notifications
  async findByUserId(
    userId: string,
    options?: FindAllNotificationsOptions
  ): Promise<{ notifications: Notification[]; total: number }> {
    return this.run(async () => {
      // Security: cap the maximum results per page to 100 (default 20)
      const limit = Math.min(options?.limit ?? 20, 100);
      const offset = options?.offset ?? 0;

      // Dynamically build the search filter for the user
      const where: Prisma.NotificationWhereInput = {};
      where.userId = userId;

      // Execute data retrieval and total count in parallel (performance optimization)
      const [rawList, total] = await Promise.all([
        this.prisma.notification.findMany({
          where,
          take: limit,
          skip: offset,
          select: this.notificationSelect,
          orderBy: { createdAt: 'desc' }, // Latest notifications first
        }),
        this.prisma.notification.count({ where }),
      ]);

      return {
        notifications: rawList.map(toNotification), // Convert each raw element
        total,
      };
    });
  }

  // Retrieve only unread notifications for a user
  async findUnreadByUserId(userId: string): Promise<Notification[]> {
    return this.run(async () => {
      const where: Prisma.NotificationWhereInput = {};
      where.userId = userId;
      where.isRead = false; // Strict filter for unread items

      const rawList = await this.prisma.notification.findMany({
        where,
        select: this.notificationSelect,
        orderBy: { createdAt: 'desc' },
      });
      return rawList.map(toNotification);
    });
  }

  // Create a new notification in the database
  async create(input: CreateNotificationInput): Promise<Notification> {
    return this.run(async () => {
      const raw = await this.prisma.notification.create({
        data: {
          message: input.message,
          type: input.type,
          isRead: false, // By default, a new notification is unread
          user: { connect: { id: input.userId } },       // Link the notification to the recipient user
          trigger: { connect: { id: input.triggerId } }, // Link the notification to the actor user
        },
        select: this.notificationSelect,
      });
      return toNotification(raw);
    });
  }

  // Mark a specific notification as read via its unique ID
  async markAsRead(id: string): Promise<Notification> {
    return this.run(async () => {
      const raw = await this.prisma.notification.update({
        where: { id },          // Target a single specific row
        data: { isRead: true }, // Force status to read
        select: this.notificationSelect,
      }); 
      return toNotification(raw); // Return the updated notification
    });
  }

  // Mark ALL unread notifications of a user as read at once
  async markAllAsRead(userId: string): Promise<void> {
    return this.run(async () => {
      const where: Prisma.NotificationWhereInput = {};
      where.userId = userId;
      where.isRead = false; // Target only those that are not yet read

      await this.prisma.notification.updateMany({
        where,
        data: { isRead: true }, // Bulk update all matching records
      });
      // Return void because updateMany does not return modified objects
    });
  }

  // Permanently delete a notification by its ID
  async delete(id: string): Promise<void> {
    return this.run(async () => {
      await this.prisma.notification.delete({
        where: { id },
      });
    });
  }
}