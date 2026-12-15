import { Router } from 'express';
import { UserController } from '../controllers/user.controller';
import { ProfileController } from '../controllers/profile.controller';
import { ArticleController } from '../controllers/article.controller';
import { CommentController } from '../controllers/comment.controller';
import { NotificationController } from '../controllers/notification.controller';
import { TagController } from '../controllers/tag.controller';

import { createUserRoutes } from './user.routes';
import { createProfileRoutes } from './profile.routes';
import { createArticleRoutes } from './article.routes';
import { createCommentRoutes } from './comment.routes';
import { createNotificationRoutes } from './notification.routes';
import { createTagRoutes } from './tag.routes';

export interface AppControllers {
  userController: UserController;
  profileController: ProfileController;
  articleController: ArticleController;
  commentController: CommentController;
  notificationController: NotificationController;
  tagController: TagController;
}

export const createApiRoutes = (controllers: AppControllers): Router => {
  const router = Router();

  router.use(createUserRoutes(controllers.userController));
  router.use(createProfileRoutes(controllers.profileController));
  router.use(createArticleRoutes(controllers.articleController));
  router.use(createCommentRoutes(controllers.commentController));
  router.use(createNotificationRoutes(controllers.notificationController));
  router.use(createTagRoutes(controllers.tagController));

  return router;
};
