import { Router } from 'express';
import { TagController } from '../controllers/tag.controller';

export const createTagRoutes = (tagController: TagController): Router => {
  const router = Router();

  router.get('/tags', tagController.getAllTags);

  return router;
};
