import rateLimit from 'express-rate-limit';
import { RATE_LIMIT_CONFIG } from '../config/constants';
import { logger } from '../utils/logger';

/**
 * Rate limiter middleware
 * Limits requests per IP address within a time window
 */
export const rateLimiter = rateLimit({
  windowMs: RATE_LIMIT_CONFIG.WINDOW_MS, // 15 minutes by default
  max: RATE_LIMIT_CONFIG.MAX_REQUESTS, // limit each IP to 100 requests per windowMs
  message: {
    error: 'Rate limit exceeded',
    message: 'Too many requests from this IP, please try again later.',
    retryAfter: Math.ceil(RATE_LIMIT_CONFIG.WINDOW_MS / 1000 / 60), // minutes
  },
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  handler: (req, res) => {
    logger.warn('Rate limit exceeded', {
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      path: req.path,
    });
    
    res.status(429).json({
      error: 'Rate limit exceeded',
      message: 'Too many requests from this IP, please try again later.',
      retryAfter: Math.ceil(RATE_LIMIT_CONFIG.WINDOW_MS / 1000 / 60),
    });
  },
  skip: (req) => {
    // Skip rate limiting for health checks
    return req.path === '/api/health';
  },
  keyGenerator: (req) => {
    // Use IP address as key, with fallback
    return req.ip || req.connection.remoteAddress || 'unknown';
  },
});

/**
 * Stricter rate limiter for case search endpoints
 */
export const caseSearchRateLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 10, // limit each IP to 10 case searches per 5 minutes
  message: {
    error: 'Case search rate limit exceeded',
    message: 'Too many case search requests, please try again later.',
    retryAfter: 5, // minutes
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    logger.warn('Case search rate limit exceeded', {
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      path: req.path,
    });
    
    res.status(429).json({
      error: 'Case search rate limit exceeded',
      message: 'Too many case search requests, please try again later.',
      retryAfter: 5,
    });
  },
  keyGenerator: (req) => {
    return req.ip || req.connection.remoteAddress || 'unknown';
  },
});

/**
 * PDF download rate limiter
 */
export const pdfDownloadRateLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 20, // limit each IP to 20 PDF downloads per 10 minutes
  message: {
    error: 'PDF download rate limit exceeded',
    message: 'Too many PDF download requests, please try again later.',
    retryAfter: 10, // minutes
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    logger.warn('PDF download rate limit exceeded', {
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      path: req.path,
    });
    
    res.status(429).json({
      error: 'PDF download rate limit exceeded',
      message: 'Too many PDF download requests, please try again later.',
      retryAfter: 10,
    });
  },
  keyGenerator: (req) => {
    return req.ip || req.connection.remoteAddress || 'unknown';
  },
}); 