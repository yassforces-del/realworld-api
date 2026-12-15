// src/presentation/http/controllers/user.controller.ts
import { Request, Response } from 'express';
import { UserService } from '../../../domain/services/user.service';
import { IJwtService } from '../../../domain/ports/jwt-service.port';
import { 
    RegisterUserDto, 
    LoginUserDto, 
    UpdateUserDto 
} from '../schemas/user.schema';
import { AppError } from '../../../domain/errors/app.error';

/**
 * Controller managing user authentication, registration, and profile operations.
 */
export class UserController {
    constructor(
        private readonly userService: UserService,
        private readonly jwtService: IJwtService
    ) {}

    /**
     * Register a new user with the provided payload.
     * Generates a signed authentication token and returns the user profile.
     */
    public readonly register = async (req: Request, res: Response): Promise<void> => {
        const dto: RegisterUserDto = req.body.user;

        const user = await this.userService.register(dto);
        const token = this.jwtService.generateToken({ id: user.id });

        res.status(201).json({
            user: {
                email: user.email,
                token,
                username: user.username,
                bio: user.bio ?? null,
                image: user.image ?? null,
            },
        });
    };

    /**
     * Authenticate user credentials against database records.
     * Returns the user profile along with a freshly generated authentication token.
     */
    public readonly login = async (req: Request, res: Response): Promise<void> => {
        const dto: LoginUserDto = req.body.user;

        const user = await this.userService.login(dto.email, dto.password);
        const token = this.jwtService.generateToken({ id: user.id });

        res.status(200).json({
            user: {
                email: user.email,
                token,
                username: user.username,
                bio: user.bio ?? null,
                image: user.image ?? null,
            },
        });
    };

    /**
     * Retrieve the profile of the currently logged-in user.
     * Relies on user context and token pre-populated by the authentication middleware.
     */
    public readonly getCurrentUser = async (req: Request, res: Response): Promise<void> => {
        const userId = req.user?.id;
        const token = req.token;

        if (!userId || !token) {
            throw AppError.unauthorized('Unauthorized');
        }

        const user = await this.userService.getById(userId);
        if (!user) {
            throw AppError.notFound('User not found');
        }

        res.status(200).json({
            user: {
                email: user.email,
                token,
                username: user.username,
                bio: user.bio ?? null,
                image: user.image ?? null,
            },
        });
    };

    /**
     * Update user profile settings.
     * Normalizes incoming nullable DTO fields to undefined to satisfy service input constraints.
     */
    public readonly updateUser = async (req: Request, res: Response): Promise<void> => {
        const userId = req.user?.id;
        const token = req.token;

        if (!userId || !token) {
            throw AppError.unauthorized('Unauthorized');
        }

        const dto: UpdateUserDto = req.body.user;

        // Map null values to undefined for the service input layer
        const updateData = {
            ...dto,
            bio: dto.bio ?? undefined,
            image: dto.image ?? undefined,
        };

        const user = await this.userService.update(userId, updateData);

        res.status(200).json({
            user: {
                email: user.email,
                token,
                username: user.username,
                bio: user.bio ?? null,
                image: user.image ?? null,
            },
        });
    };

    /**
     * Delete the currently authenticated user's account.
     * DELETE /user (Protected Route)
     */
    public readonly deleteAccount = async (req: Request, res: Response): Promise<void> => {
        const userId = req.user?.id;
        const token = req.token;

        if (!userId || !token) {
            throw AppError.unauthorized('Unauthorized');
        }

        // Delegate account deletion to the service layer
        await this.userService.delete(userId);

        // Return 204 No Content upon successful account termination
        res.status(204).send();
    };
}
