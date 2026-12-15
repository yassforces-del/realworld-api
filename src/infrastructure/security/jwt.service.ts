// src/infrastructure/security/jwt.service.ts
import jwt, { JwtPayload }from 'jsonwebtoken';
import { IJwtService } from '../../domain/ports/jwt-service.port';
import { env } from '../../config/env'; 

export class JwtService implements IJwtService {
  private readonly secretKey = env.JWT_SECRET;
  private readonly expiresIn = '1d';

  generateToken(payload: object): string {
    return jwt.sign(payload, this.secretKey, { expiresIn: this.expiresIn });
  }

  verifyToken(token: string): JwtPayload {
    try {
      return jwt.verify(token, this.secretKey) as JwtPayload;// Cast to JwtPayload to ensure the return type is correct
    } catch (error: unknown) { 
      // filtering the error to check if it's an instance of jwt.JsonWebTokenError, jwt.TokenExpiredError, or jwt.NotBeforeError
      if (
        error instanceof jwt.JsonWebTokenError || 
        error instanceof jwt.TokenExpiredError || 
        error instanceof jwt.NotBeforeError
      ) {//narrow the type of error to jwt.JsonWebTokenError, jwt.TokenExpiredError, or jwt.NotBeforeError
        
        const rootCause = error.inner;

        throw new Error('Invalid or expired token', { cause: rootCause });
      }
      
      throw error;
    }
  }
}

export const jwtService = new JwtService();
