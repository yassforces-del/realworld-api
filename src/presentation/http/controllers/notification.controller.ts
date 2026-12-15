// src/presentation/http/controllers/notification.controller.ts
import { Request, Response } from 'express';
import { NotificationService } from '../../../domain/services/notification.service';
import { AppError } from '../../../domain/errors/app.error';

export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  getNotifications = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw AppError.unauthorized('Unauthorized');
    }

    const userId = req.user.id;
    const options = {
      limit: req.query.limit ? Number(req.query.limit) : undefined,
      offset: req.query.offset ? Number(req.query.offset) : undefined,
    };

    const result = await this.notificationService.getNotifications(userId, options);
    res.status(200).json(result);
  };

  getUnreadNotifications = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw AppError.unauthorized('Unauthorized');
    }

    const userId = req.user.id;
    const notifications = await this.notificationService.getUnreadNotifications(userId);
    res.status(200).json({ notifications });
  };

  markAsRead = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw AppError.unauthorized('Unauthorized');
    }

    const userId = req.user.id;
    const { id } = req.params;

    const notification = await this.notificationService.markAsRead(id, userId);
    res.status(200).json({ notification });
  };

  markAllAsRead = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw AppError.unauthorized('Unauthorized');
    }

    const userId = req.user.id;
    await this.notificationService.markAllAsRead(userId);
    res.status(200).json({ message: 'All notifications marked as read successfully' });
  };

  deleteNotification = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw AppError.unauthorized('Unauthorized');
    }

    const userId = req.user.id;
    const { id } = req.params;

    await this.notificationService.deleteNotification(id, userId);
    res.status(204).send();
  };
}
