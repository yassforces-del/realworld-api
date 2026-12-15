// src/domain/ports/jwt-service.port.ts
export interface IJwtService {
  generateToken(payload: object): string;
  verifyToken(token: string): object; // Changed return type to object to accommodate the decoded payload
}
