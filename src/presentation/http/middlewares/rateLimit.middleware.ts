// Remplace : import rateLimit from 'express-rate-limit';
import { rateLimit } from 'express-rate-limit';

// General rate limiter for all /api routes
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: {
    errors: {
      body: ['Too many requests, please try again later.'],
    },
  },
});

// Strict rate limiter to prevent brute-force attacks on login and register
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Limit each IP to 10 authentication attempts per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: {
    errors: {
      body: ['Too many authentication attempts, please try again in 15 minutes.'],
    },
  },
});
