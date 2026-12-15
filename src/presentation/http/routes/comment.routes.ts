import { Router } from 'express';
import { CommentController } from '../controllers/comment.controller';
import { AuthMiddleware } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { createCommentSchema, updateCommentSchema } from '../schemas/comment.schema';

export const createCommentRoutes = (commentController: CommentController): Router => {
  const router = Router();

  router.get('/articles/:slug/comments', commentController.getByArticleSlug);
  router.post('/articles/:slug/comments', AuthMiddleware.handle, validate(createCommentSchema), commentController.createComment);

  router.put('/comments/:id', AuthMiddleware.handle, validate(updateCommentSchema), commentController.updateComment);
  router.delete('/comments/:id', AuthMiddleware.handle, commentController.deleteComment);

  return router;
};
