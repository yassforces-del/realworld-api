import { User } from '../../domain/models/user';
import { 
    UserRepositoryPort, 
    CreateUserInput, 
    UpdateUserInput, 
    FindAllUsersOptions 
} from '../../domain/ports/user-repository.port';
import { IPasswordHasher } from '../../domain/ports/password-hasher.port';
import { AppError } from '../../domain/errors/app.error';

export class UserService {
    constructor(
        private readonly userRepository: UserRepositoryPort,
        private readonly passwordHasher: IPasswordHasher
    ) {}

    /**
     * Register a new user entity into the system.
     */
    async register(input: CreateUserInput): Promise<User> {
        const existingEmail = await this.userRepository.findByEmail(input.email);
        if (existingEmail) {
            throw AppError.conflict('This email is already in use.');
        }

        const existingUsername = await this.userRepository.findByUsername(input.username);
        if (existingUsername) {
            throw AppError.conflict('This username is already taken.');
        }

        const hashedPassword = await this.passwordHasher.hash(input.password);
        
        return this.userRepository.create({
            ...input,
            password: hashedPassword,
        });
    }

    /**
     * Authenticate a user by matching their credentials against stored hashes.
     */
    async login(email: string, pass: string): Promise<User> {
        const authUser = await this.userRepository.findAuthCredentialsByEmail(email);
        if (!authUser) {
            throw AppError.unauthorized('Invalid credentials.');
        }

        const isValid = await this.passwordHasher.compare(pass, authUser.passwordHash);
        if (!isValid) {
            throw AppError.unauthorized('Invalid credentials.');
        }

        const { passwordHash: _passwordHash, ...cleanUser } = authUser;
        return cleanUser;
    }

    /**
     * Get a user by unique identifier.
     */
    async getById(id: string): Promise<User | null> {
        return this.userRepository.findById(id);
    }

    /**
     * List users with optional pagination parameters.
     */
    async listUsers(options?: FindAllUsersOptions): Promise<{ users: User[]; total: number }> {
        return this.userRepository.findAll(options);
    }

    /**
     * Get a user profile by username handle.
     */
    async getByUsername(username: string): Promise<User | null> {
        return this.userRepository.findByUsername(username);
    }

    /**
     * Update user profile configuration and re-hash password if provided.
     */
    async update(id: string, input: UpdateUserInput): Promise<User> {
        if (!input || Object.keys(input).length === 0) {
            throw AppError.badRequest('Update payload cannot be empty.');
        }

        const updateData = { ...input };
        if (updateData.password) {
            updateData.password = await this.passwordHasher.hash(updateData.password);
        }
        return this.userRepository.update(id, updateData);
    }

    /**
     * Delete a user account.
     */
    async delete(id: string): Promise<void> {
        const existing = await this.userRepository.findById(id);
        if (!existing) {
            throw AppError.notFound('User not found.');
        }
        await this.userRepository.delete(id);
    }
}
