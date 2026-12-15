import { Prisma, PrismaClient } from '@prisma/client';
import { User } from '../../domain/models/user';
import {
    UserRepositoryPort,
    CreateUserInput,
    UpdateUserInput,
    FindAllUsersOptions,
    UserWithPassword,
} from '../../domain/ports/user-repository.port';
import {
    publicUserSelectPayload,
    userSelectPayload,
    toUserWithCounts,
    toPrismaUserUpdateInput,
} from '../mappers/user.mapper';
import { handlePrismaError } from './prisma-error.handler';

/**
 * UserRepository implements the UserRepositoryPort interface defined in the domain layer.
 * It serves as the single source of truth and data-access layer for User entities,
 * abstracting away Prisma ORM specifics and ensuring database operations adhere to Clean Architecture.
 */
export class UserRepository implements UserRepositoryPort {
    /**
     * Initializes the repository with an instance of the Prisma Client.
     * @param prisma The injected Prisma client instance for database communication.
     */
    constructor(private readonly prisma: PrismaClient) {}

    /**
     * Payload public pour les listes et profils publics (SANS email - anti-fuite PII).
     */
    private readonly publicSelect = publicUserSelectPayload;

    /**
     * Payload privé pour l'authentification et les données sensibles (AVEC email).
     */
    private readonly privateSelect = userSelectPayload;

    /**
     * A generic execution wrapper that handles asynchronous database operations safely.
     * It catches raw Prisma exceptions and normalizes them into domain-friendly errors.
     * 
     * @template T The return type of the asynchronous operation.
     * @param fn The async function containing the Prisma operation.
     * @returns The result of the operation.
     */
    private async run<T>(fn: () => Promise<T>): Promise<T> {
        try {
            return await fn();
        } catch (error) {
            handlePrismaError(error, 'User');
        }
    }

    /**
     * Finds a single user by their unique identifier (ID).
     */
    async findById(id: string): Promise<User | null> {
        return this.run(async () => {
            const raw = await this.prisma.user.findUnique({
                where: { id },
                select: this.privateSelect,
            });
            return raw ? toUserWithCounts(raw) : null;
        });
    }

    /**
     * Finds a single user by their email address.
     * Strict auth/private context.
     */
    async findByEmail(email: string): Promise<User | null> {
        return this.run(async () => {
            const raw = await this.prisma.user.findUnique({
                where: { email },
                select: this.privateSelect,
            });
            return raw ? toUserWithCounts(raw) : null;
        });
    }

    /**
     * Finds a single user by their unique username.
     * Public profile context (GET /profiles/:username).
     */
    async findByUsername(username: string): Promise<User | null> {
        return this.run(async () => {
            const raw = await this.prisma.user.findUnique({
                where: { username },
                select: this.publicSelect,
            });
            return raw ? toUserWithCounts(raw) : null;
        });
    }

    /**
     * Retrieves user authentication credentials including the encrypted password hash.
     * This method is strictly restricted for authentication/login use cases.
     */
    async findAuthCredentialsByEmail(email: string): Promise<UserWithPassword | null> {
        return this.run(async () => {
            const raw = await this.prisma.user.findUnique({
                where: { email },
                select: {
                    ...this.privateSelect,
                    password: true,
                },
            });

            if (!raw) return null;

            return {
                ...toUserWithCounts(raw),
                passwordHash: raw.password,
            };
        });
    }

    /**
     * Retrieves a paginated list of all users (Public directory).
     */
    async findAll(options?: FindAllUsersOptions): Promise<{ users: User[]; total: number }> {
        return this.run(async () => {
            const where: Prisma.UserWhereInput = {};
            const limit = Math.min(options?.limit ?? 20, 100);
            const offset = options?.offset ?? 0;

            const [rawList, total] = await Promise.all([
                this.prisma.user.findMany({
                    where,
                    take: limit,
                    skip: offset,
                    select: this.publicSelect,
                    orderBy: { createdAt: 'desc' },
                }),
                this.prisma.user.count({ where }),
            ]);

            return {
                users: rawList.map(toUserWithCounts),
                total,
            };
        });
    }

    /**
     * Creates a new user record in the database.
     */
    async create(input: CreateUserInput): Promise<User> {
        return this.run(async () => {
            const raw = await this.prisma.user.create({
                data: input,
                select: this.privateSelect,
            });
            return toUserWithCounts(raw);
        });
    }

    /**
     * Updates an existing user record with validated partial input.
     */
    async update(id: string, input: UpdateUserInput): Promise<User> {
        return this.run(async () => {
            const prismaInput = toPrismaUserUpdateInput(input);

            const raw = await this.prisma.user.update({
                where: { id },
                data: prismaInput,
                select: this.privateSelect,
            });
            return toUserWithCounts(raw);
        });
    }

    /**
     * Deletes a user record permanently by their unique ID.
     */
    async delete(id: string): Promise<void> {
        return this.run(async () => {
            await this.prisma.user.delete({
                where: { id },
            });
        });
    }

    /**
     * Establishes a follower relationship where followerId follows followingId.
     */
    async followUser(followerId: string, followingId: string): Promise<User> {
        return this.run(async () => {
            const raw = await this.prisma.user.update({
                where: { id: followingId },
                data: { followedBy: { connect: { id: followerId } } },
                select: this.publicSelect,
            });
            return toUserWithCounts(raw);
        });
    }

    /**
     * Removes a follower relationship where followerId unfollows followingId.
     */
    async unfollowUser(followerId: string, followingId: string): Promise<User> {
        return this.run(async () => {
            const raw = await this.prisma.user.update({
                where: { id: followingId },
                data: { followedBy: { disconnect: { id: followerId } } },
                select: this.publicSelect,
            });
            return toUserWithCounts(raw);
        });
    }

    /**
     * Checks if a specific follower relationship exists in the database.
     */
    async isFollowing(followerId: string, followingId: string): Promise<boolean> {
        return this.run(async () => {
            const count = await this.prisma.user.count({
                where: {
                    id: followingId,
                    followedBy: {
                        some: {
                            id: followerId,
                        },
                    },
                },
            });
            return count > 0;
        });
    }

    /**
     * Retrieves a paginated list of followers for a given user (Public social list).
     */
    async findFollowers(
        userId: string,
        currentUserId?: string,
        options?: FindAllUsersOptions
    ): Promise<{ users: (User & { isFollowedByCurrentUser: boolean })[]; total: number }> {
        return this.findPaginatedRelations(
            { following: { some: { id: userId } } },
            currentUserId,
            options
        );
    }

    /**
     * Retrieves a paginated list of users followed by a given user (Public social list).
     */
    async findFollowing(
        userId: string,
        currentUserId?: string,
        options?: FindAllUsersOptions
    ): Promise<{ users: (User & { isFollowedByCurrentUser: boolean })[]; total: number }> {
        return this.findPaginatedRelations(
            { followedBy: { some: { id: userId } } },
            currentUserId,
            options
        );
    }

    /**
     * Shared internal helper for paginated follower/following queries with N+1 prevention.
     */
    private async findPaginatedRelations(
        where: Prisma.UserWhereInput,
        currentUserId?: string,
        options?: FindAllUsersOptions
    ): Promise<{ users: (User & { isFollowedByCurrentUser: boolean })[]; total: number }> {
        return this.run(async () => {
            const limit = Math.min(options?.limit ?? 20, 100);
            const offset = options?.offset ?? 0;

            const [rawList, total] = await Promise.all([
                this.prisma.user.findMany({
                    where,
                    take: limit,
                    skip: offset,
                    select: this.publicSelect,
                    orderBy: { createdAt: 'desc' },
                }),
                this.prisma.user.count({ where }),
            ]);

            const users = rawList.map(toUserWithCounts);

            if (!currentUserId || users.length === 0) {
                return {
                    total,
                    users: users.map(user => ({ ...user, isFollowedByCurrentUser: false })),
                };
            }

            const followedIds = await this.prisma.user.findMany({
                where: {
                    id: { in: users.map(u => u.id) },
                    followedBy: { some: { id: currentUserId } },
                },
                select: { id: true },
            }).then(list => new Set(list.map(u => u.id)));

            return {
                total,
                users: users.map(user => ({
                    ...user,
                    isFollowedByCurrentUser: followedIds.has(user.id),
                })),
            };
        });
    }
}