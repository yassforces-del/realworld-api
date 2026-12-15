import { Router } from 'express';
import { UserController } from '../controllers/user.controller';
import { AuthMiddleware } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { registerSchema, loginSchema, updateUserSchema } from '../schemas/user.schema';

export const createUserRoutes = (userController: UserController): Router => {
  const router = Router();

  // Routes publiques
  router.post('/users', validate(registerSchema), userController.register);
  router.post('/users/login', validate(loginSchema), userController.login);

  // Routes protégées
  router.get('/user', AuthMiddleware.handle, userController.getCurrentUser);
  router.put('/user', AuthMiddleware.handle, validate(updateUserSchema), userController.updateUser);
  router.delete('/user', AuthMiddleware.handle, userController.deleteAccount);

  return router;
};
