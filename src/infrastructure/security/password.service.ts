// src/infrastructure/security/password.service.ts
import bcrypt from 'bcryptjs';
import { IPasswordHasher } from '../../domain/ports/password-hasher.port';

// The class implements the domain port interface to isolate the hashing strategy from business logic
export class PasswordService implements IPasswordHasher {
  // Recommended work factor balance between security strength and server processing latency
  private readonly saltRounds = 10;

  /**
   * Generates a secure cryptographic hash for a plain text password.
   */
  async hash(password: string): Promise<string> {
    return bcrypt.hash(password, this.saltRounds);
  }

  /**
   * Securely compares a plain text password against an existing hash using timing-attack safe comparison.
   */
  async compare(password: string, hashedPassword: string): Promise<boolean> {
    return bcrypt.compare(password, hashedPassword);
  }
}
