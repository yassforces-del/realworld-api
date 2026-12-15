import { Notification } from '../models/notification';
import { 
  NotificationRepositoryPort, 
  FindAllNotificationsOptions, 
  CreateNotificationInput 
} from '../ports/notification-repository.port';
import { AppError } from '../../domain/errors/app.error';

export class NotificationService {
  /**
   * Manual constructor injection ensures the core domain remains decoupled 
   * from infrastructure details, making it fully testable with Jest mocks.
   */
  constructor(private readonly notificationRepo: NotificationRepositoryPort) {}

  /**
   * Retrieves a paginated list of notifications for a specific user along with the total metric count.
   */
  async getNotifications(
    userId: string,
    options?: FindAllNotificationsOptions
  ): Promise<{ notifications: Notification[]; total: number }> {
    return this.notificationRepo.findByUserId(userId, options);
  }

  /**
   * Fetches all unread notifications for a user to feed the real-time UI badge counters.
   */
  async getUnreadNotifications(userId: string): Promise<Notification[]> {
    return this.notificationRepo.findUnreadByUserId(userId);
  }

  /**
   * Creates a new notification (e.g., when a user receives a follow, like, or comment).
   */
  async createNotification(input: CreateNotificationInput): Promise<Notification> {
    return this.notificationRepo.create(input);
  }

  /**
   * Updates a single target notification milestone to read status, 
   * with strict ownership verification (Security 404 / 403).
   */
  async markAsRead(id: string, userId: string): Promise<Notification> {
    // 1. First, fetch the target notification
    const notification = await this.notificationRepo.findById(id);

    // 2. Fallback / 404 if the notification does not exist
    if (!notification) {
      throw AppError.notFound('Notification not found.');
    }

    // 3. Fallback / 403 if the notification belongs to another user
    if (notification.userId !== userId) {
      throw AppError.forbidden("You are not authorized to modify this notification.");
    }

    return this.notificationRepo.markAsRead(id);
  }

  /**
   * Atomically sets all unread notification markers to read for the currently authenticated user session.
   */
  async markAllAsRead(userId: string): Promise<void> {
    return this.notificationRepo.markAllAsRead(userId);
  }

  /**
   * Deletes a specific notification by its unique identifier, 
   * with strict ownership verification.
   */
  async deleteNotification(id: string, userId: string): Promise<void> {
    // 1. First, fetch the target notification
    const notification = await this.notificationRepo.findById(id);

    // 2. Fallback / 404 if the notification does not exist
    if (!notification) {
      throw AppError.notFound('Notification not found.');
    }

    // 3. Fallback / 403 if the notification belongs to another user
    if (notification.userId !== userId) {
      throw AppError.forbidden("You are not authorized to delete this notification.");
    }

    return this.notificationRepo.delete(id);
  }
}