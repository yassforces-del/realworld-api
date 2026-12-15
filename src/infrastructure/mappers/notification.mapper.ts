import { Prisma } from '@prisma/client';
import { Notification } from '../../domain/models/notification';

export const notificationSelectPayload = {
  id: true,
  userId: true,
  triggerId: true,
  type: true,
  message: true,
  isRead: true,
  createdAt: true,
} as const;

export type PrismaNotificationWithRelations = Prisma.NotificationGetPayload<{
  select: typeof notificationSelectPayload;
}>;

export function toNotification(raw: PrismaNotificationWithRelations): Notification {
  return {
    id: raw.id,
    userId: raw.userId,
    triggerId: raw.triggerId,
    type: raw.type,
    message: raw.message,
    isRead: raw.isRead,
    createdAt: raw.createdAt,
  };
}
