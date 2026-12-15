// src/presentation/http/controllers/profile.controller.ts
import { Request, Response } from 'express';
import { ProfileService } from '../../../domain/services/profile.service';
import { AppError } from '../../../domain/errors/app.error';


export class ProfileController {
    constructor(private readonly profileService: ProfileService) {}

    /**
     * Retrieve a user profile by username
     * GET /api/profiles/:username (Public / Optional Auth Route)
     */
    getProfile = async (req: Request, res: Response): Promise<void> => {
        const { username } = req.params;
        const currentUserId = req.user?.id;

        const profile = await this.profileService.getByUsername(username, currentUserId);
        res.status(200).json(profile);
    };

    /**
     * Retrieve followers list for a profile
     * GET /api/profiles/:username/followers
     */
        getFollowers = async (req: Request, res: Response): Promise<void> => {
        const { username } = req.params;
        const limit = Number(req.query.limit) ;
        const offset = Number(req.query.offset);

        const currentUserId = req.user?.id;
        const result = await this.profileService.getProfileFollowers(username, currentUserId, { limit, offset });
        res.status(200).json(result);
    };


    /**
     * Follow a user
     * POST /api/profiles/:username/follow (Protected Route)
     */
    follow = async (req: Request, res: Response): Promise<void> => {
        const currentUserId = req.user?.id;
        if (!currentUserId) {
            throw AppError.unauthorized('Unauthorized - Missing user context');
        }

        const { username } = req.params;
        const profile = await this.profileService.follow(currentUserId, username);
        res.status(200).json(profile);
    };

    /**
     * Unfollow a user
     * DELETE /api/profiles/:username/follow (Protected Route)
     */
    unfollow = async (req: Request, res: Response): Promise<void> => {
        const currentUserId = req.user?.id;
        if (!currentUserId) {
            throw AppError.unauthorized('Unauthorized - Missing user context');
        }

        const { username } = req.params;
        const profile = await this.profileService.unfollow(currentUserId, username);
        res.status(200).json(profile);
    };
}
