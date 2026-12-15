import { User } from '../models/user';

/**
 * Data required to register or create a new user
 */
export interface CreateUserInput {
  email: string;
  username: string;
  password: string;
  bio?: string; // Optional user biography
  image?: string; // Optional profile picture URL
}

/**
 * Data allowed to update an existing user's profile
 * All fields are optional since updates can be partial
 */
export interface UpdateUserInput {
  email?: string;
  username?: string;
  password?: string;
  bio?: string;
  image?: string;
}

/**
 * Pagination options used when querying the user database
 */
export interface FindAllUsersOptions {
  limit?: number; // Maximum number of items to return
  offset?: number; // Number of items to skip for pagination
}

/**
 * Domain-specific wrapper that extends the base User entity
 * to explicitly include the hashed password required during authentication
 */
export type UserWithPassword = User & { passwordHash: string };

/**
 * Outbound Port defining the boundary contract for User Data Access
 * Following Hexagonal Architecture, any database adapter must implement this interface
 */
export interface UserRepositoryPort {
  // --- Basic Queries ---
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  findByUsername(username: string): Promise<User | null>;
  
  /**
   * Securely retrieves full user credentials including the password hash for login verification.
   * This isolates sensitive auth data from standard, password-less user domain models.
   */
  findAuthCredentialsByEmail(email: string): Promise<UserWithPassword | null>;

  // --- Collection Queries & Paginated Lists ---
  findAll(options?: FindAllUsersOptions): Promise<{ users: User[]; total: number }>;
  
  // --- Command / Mutation Operations ---
  create(input: CreateUserInput): Promise<User>;
  update(id: string, input: UpdateUserInput): Promise<User>;
  delete(id: string): Promise<void>;
  
  // --- Social / Relationship Operations ---
  followUser(followerId: string, followingId: string): Promise<User>;
  unfollowUser(followerId: string, followingId: string): Promise<User>;
  isFollowing(followerId: string, followingId: string): Promise<boolean>; 
  findFollowers(
    userId: string, 
    currentUserId?: string, 
    options?: { limit?: number; offset?: number }
    ): Promise<{ users: (User & { isFollowedByCurrentUser: boolean })[]; total: number }>;}
