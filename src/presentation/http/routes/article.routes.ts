import { Router } from 'express';
import { ArticleController } from '../controllers/article.controller';
import { AuthMiddleware } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import {
  createArticleSchema,
  updateArticleSchema,
  listArticlesQuerySchema,
  feedArticlesQuerySchema,
} from '../schemas/article.schema';

export const createArticleRoutes = (articleController: ArticleController): Router => {
  const router = Router();

  router.get('/articles', validate(listArticlesQuerySchema), articleController.listArticles);
  router.get('/articles/feed', AuthMiddleware.handle, validate(feedArticlesQuerySchema), articleController.getFeed);
  router.get('/articles/:slug', articleController.getArticleBySlug);

  router.post('/articles', AuthMiddleware.handle, validate(createArticleSchema), articleController.createArticle);
  router.put('/articles/:id', AuthMiddleware.handle, validate(updateArticleSchema), articleController.updateArticle);
  router.delete('/articles/:id', AuthMiddleware.handle, articleController.deleteArticle);

  router.post('/articles/:slug/favorite', AuthMiddleware.handle, articleController.favoriteArticle);
  router.delete('/articles/:slug/favorite', AuthMiddleware.handle, articleController.unfavoriteArticle);

  return router;
};
