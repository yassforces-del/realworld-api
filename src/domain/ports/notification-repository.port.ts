import { Notification } from '../models/notification';
export interface CreateNotificationInput {
  userId: string;       // L'utilisateur qui reçoit la notification
  triggerId: string;    // L'utilisateur qui a déclenché l'action (follow, like, comment)
  type: 'FOLLOW' | 'LIKE' | 'COMMENT';
  message: string;
}

export interface FindAllNotificationsOptions {
  limit?: number;
  offset?: number;
}

export interface NotificationRepositoryPort {
  findById(id: string): Promise<Notification | null>;
  findByUserId(userId: string, options?: FindAllNotificationsOptions): Promise<{ notifications: Notification[]; total: number }>;
  findUnreadByUserId(userId: string): Promise<Notification[]>;
  create(input: CreateNotificationInput): Promise<Notification>;
  markAsRead(id: string): Promise<Notification>;
  markAllAsRead(userId: string): Promise<void>;
  delete(id: string): Promise<void>;
}
