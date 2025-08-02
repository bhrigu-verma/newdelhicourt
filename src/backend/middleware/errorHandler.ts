import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';
import { HTTP_STATUS, ERROR_MESSAGES } from '../config/constants';

export interface AppError extends Error {
  statusCode?: number;
  isOperational?: boolean;
  code?: string;
}

/**
 * Custom error class for application errors
 */
export class ApplicationError extends Error implements AppError {
  public statusCode: number;
  public isOperational: boolean;
  public code?: string;

  constructor(message: string, statusCode: number = 500, code?: string) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    this.code = code;

    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Create operational errors
 */
export const createError = {
  badRequest: (message: string, code?: string) => 
    new ApplicationError(message, HTTP_STATUS.BAD_REQUEST, code),
  
  unauthorized: (message: string = 'Unauthorized', code?: string) => 
    new ApplicationError(message, HTTP_STATUS.UNAUTHORIZED, code),
  
  forbidden: (message: string = 'Forbidden', code?: string) => 
    new ApplicationError(message, HTTP_STATUS.FORBIDDEN, code),
  
  notFound: (message: string = 'Not found', code?: string) => 
    new ApplicationError(message, HTTP_STATUS.NOT_FOUND, code),
  
  conflict: (message: string, code?: string) => 
    new ApplicationError(message, HTTP_STATUS.CONFLICT, code),
  
  unprocessableEntity: (message: string, code?: string) => 
    new ApplicationError(message, HTTP_STATUS.UNPROCESSABLE_ENTITY, code),
  
  internalServer: (message: string = 'Internal server error', code?: string) => 
    new ApplicationError(message, HTTP_STATUS.INTERNAL_SERVER_ERROR, code),
  
  serviceUnavailable: (message: string = 'Service unavailable', code?: string) => 
    new ApplicationError(message, HTTP_STATUS.SERVICE_UNAVAILABLE, code),
};

/**
 * Error handler middleware
 */
export const errorHandler = (
  error: AppError,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  let { statusCode, message } = error;

  // Log the error
  logger.error('Error occurred', {
    error: error.message,
    stack: error.stack,
    statusCode: statusCode || 500,
    path: req.path,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
  });

  // Set default status code if not provided
  if (!statusCode) {
    statusCode = HTTP_STATUS.INTERNAL_SERVER_ERROR;
  }

  // Handle specific error types
  if (error.name === 'ValidationError') {
    statusCode = HTTP_STATUS.BAD_REQUEST;
    message = ERROR_MESSAGES.VALIDATION_ERROR;
  } else if (error.name === 'CastError') {
    statusCode = HTTP_STATUS.BAD_REQUEST;
    message = 'Invalid ID format';
  } else if (error.code === 'ENOTFOUND') {
    statusCode = HTTP_STATUS.SERVICE_UNAVAILABLE;
    message = ERROR_MESSAGES.NETWORK_ERROR;
  } else if (error.code === 'ECONNREFUSED') {
    statusCode = HTTP_STATUS.SERVICE_UNAVAILABLE;
    message = ERROR_MESSAGES.COURT_UNAVAILABLE;
  } else if (error.code === 'ETIMEDOUT') {
    statusCode = HTTP_STATUS.SERVICE_UNAVAILABLE;
    message = ERROR_MESSAGES.NETWORK_ERROR;
  }

  // Don't leak error details in production
  if (process.env.NODE_ENV === 'production' && !error.isOperational) {
    message = ERROR_MESSAGES.INTERNAL_ERROR;
  }

  // Send error response
  res.status(statusCode).json({
    error: true,
    message,
    statusCode,
    code: error.code,
    ...(process.env.NODE_ENV === 'development' && {
      stack: error.stack,
      details: error.message,
    }),
  });
};

/**
 * Async error handler wrapper
 */
export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

/**
 * 404 handler for unmatched routes
 */
export const notFoundHandler = (req: Request, res: Response): void => {
  logger.warn('Route not found', {
    path: req.path,
    method: req.method,
    ip: req.ip,
  });

  res.status(HTTP_STATUS.NOT_FOUND).json({
    error: true,
    message: 'Route not found',
    statusCode: HTTP_STATUS.NOT_FOUND,
    path: req.path,
  });
};

/**
 * Validation error handler
 */
export const validationErrorHandler = (error: any, req: Request, res: Response, next: NextFunction): void => {
  if (error.name === 'ValidationError') {
    const errors = Object.values(error.errors).map((err: any) => err.message);
    
    logger.warn('Validation error', {
      errors,
      path: req.path,
      method: req.method,
    });

    res.status(HTTP_STATUS.BAD_REQUEST).json({
      error: true,
      message: ERROR_MESSAGES.VALIDATION_ERROR,
      statusCode: HTTP_STATUS.BAD_REQUEST,
      details: errors,
    });
  } else {
    next(error);
  }
};

/**
 * Database error handler
 */
export const databaseErrorHandler = (error: any, req: Request, res: Response, next: NextFunction): void => {
  if (error.code === 'P2002') {
    // Unique constraint violation
    logger.warn('Database unique constraint violation', {
      error: error.message,
      path: req.path,
    });

    res.status(HTTP_STATUS.CONFLICT).json({
      error: true,
      message: 'Resource already exists',
      statusCode: HTTP_STATUS.CONFLICT,
    });
  } else if (error.code === 'P2025') {
    // Record not found
    logger.warn('Database record not found', {
      error: error.message,
      path: req.path,
    });

    res.status(HTTP_STATUS.NOT_FOUND).json({
      error: true,
      message: ERROR_MESSAGES.CASE_NOT_FOUND,
      statusCode: HTTP_STATUS.NOT_FOUND,
    });
  } else if (error.code?.startsWith('P')) {
    // Other Prisma errors
    logger.error('Database error', {
      error: error.message,
      code: error.code,
      path: req.path,
    });

    res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
      error: true,
      message: ERROR_MESSAGES.DATABASE_ERROR,
      statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
    });
  } else {
    next(error);
  }
}; 