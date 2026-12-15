import winston from 'winston';

const { combine, timestamp, printf, colorize, errors, json } = winston.format;

const sanitizeData = (data: unknown, seen = new WeakSet()): unknown => {
  if (!data || typeof data !== 'object') {
    return data;
  }
  if (seen.has(data)) {
    return '[Circular]';
  }
  seen.add(data);

  if (Array.isArray(data)) {
    return data.map((item) => sanitizeData(item, seen));
  }

  const sensitiveKeys = ['token', 'authorization', 'password', 'secret', 'cookie', 'key'];
  const obj = data as Record<string, unknown>;
  const clone: Record<string, unknown> = {};

  for (const key of Object.keys(obj)) {
    const isSensitive = sensitiveKeys.some((s) => key.toLowerCase().includes(s));
    clone[key] = isSensitive ? '***REDACTED***' : sanitizeData(obj[key], seen);
  }
  return clone;
};

const redactFormat = winston.format((info) => {
  const internalKeys = ['level', 'message', 'timestamp', 'splat', 'stack'];
  for (const key of Object.keys(info)) {
    if (!internalKeys.includes(key)) {
      info[key] = sanitizeData(info[key]);
    }
  }
  return info;
});

const consoleFormat = printf(({ timestamp, level, message, ...meta }) => {
  const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
  return `${String(timestamp)} [${String(level)}]: ${String(message)}${metaStr}`;
});

const transports: winston.transport[] = [
  ...(process.env.NODE_ENV !== 'test'
    ? [
        new winston.transports.Console({
          format: combine(
            colorize(),
            timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
            consoleFormat
          ),
        }),
      ]
    : []),
  new winston.transports.File({
    filename: 'logs/error.log',
    level: 'error',
    format: combine(timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }), json()),
  }),
  new winston.transports.File({
    filename: 'logs/combined.log',
    format: combine(timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }), json()),
  }),
];

export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: combine(errors({ stack: true }), redactFormat()),
  transports,
});

export default logger;
