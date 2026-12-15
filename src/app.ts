import 'express-async-errors';
import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';

import { prisma } from './infrastructure/prisma/client';
import { jwtService } from './infrastructure/security/jwt.service';
import { PasswordService } from './infrastructure/security/password.service';

// Repositories
import { UserRepository } from './infrastructure/prisma/user.repository';
import { ArticleRepository } from './infrastructure/prisma/article.repository';
import { CommentRepository } from './infrastructure/prisma/comment.repository';
import { NotificationRepository } from './infrastructure/prisma/notification.repository';

// Services
import { UserService } from './domain/services/user.service';
import { ProfileService } from './domain/services/profile.service';
import { ArticleService } from './domain/services/article.service';
import { CommentService } from './domain/services/comment.service';
import { NotificationService } from './domain/services/notification.service';
import { TagService } from './domain/services/tag.service';

// Controllers
import { UserController } from './presentation/http/controllers/user.controller';
import { ProfileController } from './presentation/http/controllers/profile.controller';
import { ArticleController } from './presentation/http/controllers/article.controller';
import { CommentController } from './presentation/http/controllers/comment.controller';
import { NotificationController } from './presentation/http/controllers/notification.controller';
import { TagController } from './presentation/http/controllers/tag.controller';

// Routes & Middlewares
import { createApiRoutes } from './presentation/http/routes';
import { errorMiddleware } from './presentation/http/middlewares/error.middleware';
import { apiLimiter, authLimiter } from './presentation/http/middlewares/rateLimit.middleware';
import { AppError } from './domain/errors/app.error';

export const createApp = (): Express => {
  const app = express();

  // 1. Global security and body-parsing middlewares
  // Trust only the first proxy in front of the app (e.g., Railway) to read the real client IP address
  app.set('trust proxy', 1); // Trust first proxy (Railway) to read real client IP 
  app.use(helmet()); // Adds security HTTP headers (XSS, clickjacking, hides X-Powered-By)
  app.use(cors()); // Adds Access-Control-Allow-Origin: * to allow frontend requests
  app.use(express.json()); // Parses incoming JSON payloads into req.body

  // Rate limiting
  app.use('/api', apiLimiter);
  app.use('/api/users', authLimiter);

  // 2. Dependency injection (Repositories -> Services -> Controllers)
  const passwordService = new PasswordService();

  const userRepository = new UserRepository(prisma);
  const articleRepository = new ArticleRepository(prisma);
  const commentRepository = new CommentRepository(prisma);
  const notificationRepository = new NotificationRepository(prisma);

  const userService = new UserService(userRepository, passwordService);
  const profileService = new ProfileService(userRepository);
  const articleService = new ArticleService(articleRepository);
  const commentService = new CommentService(commentRepository);
  const notificationService = new NotificationService(notificationRepository);
  const tagService = new TagService(articleRepository);

  const controllers = {
    userController: new UserController(userService, jwtService),
    profileController: new ProfileController(profileService),
    articleController: new ArticleController(articleService),
    commentController: new CommentController(commentService),
    notificationController: new NotificationController(notificationService),
    tagController: new TagController(tagService),
  };

  // 3. Mount API routes
  app.use('/api', createApiRoutes(controllers));

  // 4. Handle unmatched routes (404 Not Found)
  app.use((_req, _res, next) => {
    next(AppError.notFound('Route not found'));
  });

  // 5. Global error-handling middleware (must always be registered last)
  app.use(errorMiddleware);

  return app;
};
