import { UserRepositoryPort } from '../ports/user-repository.port';
import { AppError } from '../errors/app.error';

export class ProfileService {
    constructor(private readonly userRepository: UserRepositoryPort) {}

    /**
     * Retrieve a public user profile by username, including the following status
     * relative to the currently authenticated user.
     */
    async getByUsername(username: string, currentUserId?: string) {
        const targetUser = await this.userRepository.findByUsername(username);
        if (!targetUser) {
            throw AppError.notFound('Profile not found.');
        }

        let following = false;
        if (currentUserId) {
            following = await this.userRepository.isFollowing(currentUserId, targetUser.id);
        }

        return {
            profile: {
                username: targetUser.username,
                bio: targetUser.bio ?? null,
                image: targetUser.image ?? null,
                following,
            },
        };
    }

    /**
     * Retrieve followers list for a profile.
     * Maps the strict infrastructure intersection into an aligned API DTO payload.
     */
    async getProfileFollowers(username: string, currentUserId?: string, options?: { limit?: number; offset?: number }) {
    const targetUser = await this.userRepository.findByUsername(username);
    if (!targetUser) {
        throw AppError.notFound('Profile not found.');
    }

    const { users, total } = await this.userRepository.findFollowers(targetUser.id, currentUserId, options) 

    const profiles = users.map(user => ({
        username: user.username,
        bio: user.bio ?? null,
        image: user.image ?? null,
        following: user.isFollowedByCurrentUser, // 
    }));

    return {
        profiles,
        total,
    };
}

    /**
     * Follow a target user profile.
     */
    async follow(currentUserId: string, username: string) {
        const targetUser = await this.userRepository.findByUsername(username);
        if (!targetUser) {
            throw AppError.notFound('Profile not found.');
        }

        if (currentUserId === targetUser.id) {
            throw AppError.badRequest('You cannot follow yourself.');
        }

        await this.userRepository.followUser(currentUserId, targetUser.id);

        return {
            profile: {
                username: targetUser.username,
                bio: targetUser.bio ?? null,
                image: targetUser.image ?? null,
                following: true,
            },
        };
    }

    /**
     * Unfollow a target user profile.
     */
    async unfollow(currentUserId: string, username: string) {
        const targetUser = await this.userRepository.findByUsername(username);
        if (!targetUser) {
            throw AppError.notFound('Profile not found.');
        }

        if (currentUserId === targetUser.id) {
            throw AppError.badRequest('You cannot unfollow yourself.');
        }

        await this.userRepository.unfollowUser(currentUserId, targetUser.id);

        return {
            profile: {
                username: targetUser.username,
                bio: targetUser.bio ?? null,
                image: targetUser.image ?? null,
                following: false,
            },
        };
    }
}
