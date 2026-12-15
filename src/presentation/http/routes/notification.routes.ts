import { Router } from 'express';
import { NotificationController } from '../controllers/notification.controller';
import { AuthMiddleware } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { getNotificationsQuerySchema } from '../schemas/notification.schema';

export const createNotificationRoutes = (notificationController: NotificationController): Router => {
  const router = Router();

  router.get('/notifications', AuthMiddleware.handle, validate(getNotificationsQuerySchema), notificationController.getNotifications);
  router.get('/notifications/unread', AuthMiddleware.handle, notificationController.getUnreadNotifications);

  router.put('/notifications/read-all', AuthMiddleware.handle, notificationController.markAllAsRead);
  router.put('/notifications/:id/read', AuthMiddleware.handle, notificationController.markAsRead);
  router.delete('/notifications/:id', AuthMiddleware.handle, notificationController.deleteNotification);

  return router;
};
