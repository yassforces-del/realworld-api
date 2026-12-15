/* eslint-disable @typescript-eslint/unbound-method */
import { UserService } from './user.service';
import { UserRepositoryPort } from '../ports/user-repository.port';
import { IPasswordHasher } from '../ports/password-hasher.port';
import { User } from '../models/user';
import { AppError } from '../errors/app.error';

describe('UserService (Unit Tests)', () => {
  let userService: UserService;
  let mockUserRepository: jest.Mocked<UserRepositoryPort>;
  let mockPasswordHasher: jest.Mocked<IPasswordHasher>;

  const fakeUser: User = {
    id: 'user-123',
    email: 'yassine@test.com',
    username: 'yassine',
    bio: undefined,
    image: undefined,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    mockUserRepository = {
      findByEmail: jest.fn(),
      findByUsername: jest.fn(),
      findAuthCredentialsByEmail: jest.fn(),
      findById: jest.fn(),
      findAll: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      isFollowing: jest.fn(),
      followUser: jest.fn(),
      unfollowUser: jest.fn(),
      findFollowers: jest.fn(),
    };

    mockPasswordHasher = {
      hash: jest.fn(),
      compare: jest.fn(),
    };

    userService = new UserService(mockUserRepository, mockPasswordHasher);
  });

  describe('register', () => {
    it('should hash password and create a new user when email and username are available', async () => {
      mockUserRepository.findByEmail.mockResolvedValue(null);
      mockUserRepository.findByUsername.mockResolvedValue(null);
      mockPasswordHasher.hash.mockResolvedValue('hashed_password_123');
      mockUserRepository.create.mockResolvedValue(fakeUser);

      const result = await userService.register({
        email: 'yassine@test.com',
        username: 'yassine',
        password: 'plainPassword123',
      });

      expect(mockPasswordHasher.hash).toHaveBeenCalledWith('plainPassword123');
      expect(mockUserRepository.create).toHaveBeenCalledWith({
        email: 'yassine@test.com',
        username: 'yassine',
        password: 'hashed_password_123',
      });
      expect(result).toEqual(fakeUser);
    });

    it('should throw 409 Conflict when email is already in use', async () => {
      mockUserRepository.findByEmail.mockResolvedValue(fakeUser);

      await expect(
        userService.register({
          email: 'yassine@test.com',
          username: 'autre',
          password: 'plainPassword123',
        })
      ).rejects.toThrow(AppError.conflict('This email is already in use.'));

      expect(mockUserRepository.create).not.toHaveBeenCalled();
    });

    it('should throw 409 Conflict when username is already taken', async () => {
      mockUserRepository.findByEmail.mockResolvedValue(null);
      mockUserRepository.findByUsername.mockResolvedValue(fakeUser);

      await expect(
        userService.register({
          email: 'autre@test.com',
          username: 'yassine',
          password: 'plainPassword123',
        })
      ).rejects.toThrow(AppError.conflict('This username is already taken.'));

      expect(mockUserRepository.create).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('should return clean user without passwordHash when credentials are valid', async () => {
      mockUserRepository.findAuthCredentialsByEmail.mockResolvedValue({
        ...fakeUser,
        passwordHash: 'hashed_password_123',
      });
      mockPasswordHasher.compare.mockResolvedValue(true);

      const result = await userService.login('yassine@test.com', 'plainPassword123');

      expect(mockPasswordHasher.compare).toHaveBeenCalledWith(
        'plainPassword123',
        'hashed_password_123'
      );
      expect(result).toEqual(fakeUser);
      expect('passwordHash' in result).toBe(false);
    });

    it('should throw 401 Unauthorized when email does not exist', async () => {
      mockUserRepository.findAuthCredentialsByEmail.mockResolvedValue(null);

      await expect(
        userService.login('inconnu@test.com', 'plainPassword123')
      ).rejects.toThrow(AppError.unauthorized('Invalid credentials.'));
    });

    it('should throw 401 Unauthorized when password is incorrect', async () => {
      mockUserRepository.findAuthCredentialsByEmail.mockResolvedValue({
        ...fakeUser,
        passwordHash: 'hashed_password_123',
      });
      mockPasswordHasher.compare.mockResolvedValue(false);

      await expect(
        userService.login('yassine@test.com', 'mauvaisMotDePasse')
      ).rejects.toThrow(AppError.unauthorized('Invalid credentials.'));
    });
  });

  describe('update', () => {
    it('should re-hash password when updating password', async () => {
      mockPasswordHasher.hash.mockResolvedValue('new_hashed_password');
      mockUserRepository.update.mockResolvedValue(fakeUser);

      await userService.update('user-123', { password: 'newPassword123' });

      expect(mockPasswordHasher.hash).toHaveBeenCalledWith('newPassword123');
      expect(mockUserRepository.update).toHaveBeenCalledWith('user-123', {
        password: 'new_hashed_password',
      });
    });

    it('should throw 400 BadRequest when update payload is empty', async () => {
      await expect(userService.update('user-123', {})).rejects.toThrow(
        AppError.badRequest('Update payload cannot be empty.')
      );

      expect(mockUserRepository.update).not.toHaveBeenCalled();
    });
  });

  describe('delete', () => {
    it('should throw 404 NotFound when trying to delete a non-existent user', async () => {
      mockUserRepository.findById.mockResolvedValue(null);

      await expect(userService.delete('user-inexistant')).rejects.toThrow(
        AppError.notFound('User not found.')
      );

      expect(mockUserRepository.delete).not.toHaveBeenCalled();
    });
  });
});
