import { Router } from 'express';
import { ProfileController } from '../controllers/profile.controller';
import { AuthMiddleware } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { usernameParamSchema, getFollowersSchema } from '../schemas/profile.schema';

export const createProfileRoutes = (profileController: ProfileController): Router => {
  const router = Router();
router.get('/profiles/:username', validate(usernameParamSchema), profileController.getProfile);
router.get('/profiles/:username/followers', validate(getFollowersSchema), profileController.getFollowers);

router.post('/profiles/:username/follow', AuthMiddleware.handle, validate(usernameParamSchema), profileController.follow);
router.delete('/profiles/:username/follow', AuthMiddleware.handle, validate(usernameParamSchema), profileController.unfollow);

  
  return router;
};
