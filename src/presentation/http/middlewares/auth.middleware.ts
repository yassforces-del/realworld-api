import { Request, Response, NextFunction } from 'express';
import { jwtService } from '../../../infrastructure/security/jwt.service';
import { AppError } from '../../../domain/errors/app.error';

export class AuthMiddleware {
    public static handle = (
        req: Request,
        _res: Response,
        next: NextFunction
    ): void => {
        try {
            const authHeader = req.headers.authorization;

            if (!authHeader || !authHeader.startsWith('Token ')) {
                throw AppError.unauthorized('Missing or invalid authorization token');
            }

            const token = authHeader.split(' ')[1];
            const decoded = jwtService.verifyToken(token) as { id: string; email: string };

            // we store the decoded user information and token in the request object for downstream middlewares and controllers to use
            req.user = decoded;
            req.token = token; 

            next();
        } catch (error) {
            if (error instanceof AppError) {
                throw error; // Propagate known AppErrors to the global error handler
            }
            throw AppError.unauthorized('Invalid or expired token');
        }
    };
}
