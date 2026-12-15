import { Prisma } from '@prisma/client';
import { User } from '../../domain/models/user';
import { UpdateUserInput } from '../../domain/ports/user-repository.port';

/**
 * publicUserSelectPayload defines the precise fields and relational counts to retrieve 
 * for public contexts (lists, followers, article authors). 
 * EXCLUDES sensitive PII like 'email' to prevent data leakage.
 */
export const publicUserSelectPayload = {
    id: true,
    username: true,
    bio: true,
    image: true,
    createdAt: true,
    updatedAt: true,
    _count: {
        select: {
            followedBy: true, // Counts total followers for the user
            following: true,  // Counts total users this user is following
            articles: true,   // Counts total articles authored by the user
            comments: true,   // Counts total comments posted by the user
        },
    },
} as const;

/**
 * userSelectPayload includes everything in publicUserSelectPayload PLUS the sensitive email field.
 * STRICTLY restricted for authenticated/private user operations (login, session, personal profile).
 */
export const userSelectPayload = {
    ...publicUserSelectPayload,
    email: true,
} as const;

/**
 * PrismaPublicUser represents the raw database shape when fetching public user data.
 */
export type PrismaPublicUser = Prisma.UserGetPayload<{
    select: typeof publicUserSelectPayload;
}>;

/**
 * PrismaUserWithCounts represents the raw database shape when fetching private/auth user data (includes email).
 */
export type PrismaUserWithCounts = Prisma.UserGetPayload<{
    select: typeof userSelectPayload;
}>;

/**
 * Transforms a raw database entity (either public or private) into a clean domain User entity.
 * Safely handles raw records that may or may not include the email field.
 * 
 * @param raw The raw database user object fetched with public or private select payloads.
 * @returns A clean domain User model instance.
 */
export function toUserWithCounts(raw: PrismaPublicUser | PrismaUserWithCounts): User {
    return {
        id: raw.id,
        // Safely include email if present in the raw payload (private select), otherwise default/omit safely
        email: 'email' in raw && raw.email !== undefined ? raw.email : '',
        username: raw.username,
        // Fallback null or empty values to undefined to match domain model expectations
        bio: raw.bio ?? undefined,
        image: raw.image ?? undefined,
        createdAt: raw.createdAt,
        updatedAt: raw.updatedAt,
        // Safely extract relational counts from Prisma's _count aggregate object with fallback to 0
        followersCount: raw._count?.followedBy ?? 0,
        followingCount: raw._count?.following ?? 0,
        articlesCount: raw._count?.articles ?? 0,
        commentsCount: raw._count?.comments ?? 0,
    };
}

/**
 * Converts a domain-level update input payload into a Prisma-compatible update input object.
 * This ensures that only fields explicitly provided (not undefined) are passed to Prisma,
 * preventing accidental overwrites or database update errors.
 * 
 * @param input The partial update input from the application/domain layer.
 * @returns A strictly typed Prisma.UserUpdateInput object containing only defined fields.
 */
export function toPrismaUserUpdateInput(
    input: UpdateUserInput
): Prisma.UserUpdateInput {
    // Initialize an empty data object for Prisma update operation
    const data: Prisma.UserUpdateInput = {};

    // Conditionally attach fields only if they are explicitly defined in the input
    if (input.email !== undefined) data.email = input.email;
    if (input.username !== undefined) data.username = input.username;
    if (input.password !== undefined) data.password = input.password;
    if (input.bio !== undefined) data.bio = input.bio;
    if (input.image !== undefined) data.image = input.image;

    // Return the sanitized update payload
    return data;
}