import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { createError } from './errorHandler';
import { logger } from '../utils/logger';

/**
 * Zod schema for case search validation
 */
export const caseSearchSchema = z.object({
  caseType: z.string()
    .min(1, 'Case type is required')
    .max(100, 'Case type must be less than 100 characters'),
  caseNumber: z.string()
    .min(1, 'Case number is required')
    .max(50, 'Case number must be less than 50 characters')
    .regex(/^[A-Za-z0-9\/\-\.]+$/, 'Invalid case number format'),
  filingYear: z.number()
    .int('Filing year must be an integer')
    .min(1900, 'Filing year must be at least 1900')
    .max(new Date().getFullYear() + 1, 'Filing year cannot be in the future'),
});

/**
 * Zod schema for pagination validation
 */
export const paginationSchema = z.object({
  page: z.number().int().min(1).default(1),
  limit: z.number().int().min(1).max(100).default(10),
});

/**
 * Zod schema for case ID validation
 */
export const caseIdSchema = z.object({
  caseId: z.string()
    .regex(/^\d+$/, 'Case ID must be a number'),
});

/**
 * Zod schema for order ID validation
 */
export const orderIdSchema = z.object({
  orderId: z.string()
    .regex(/^\d+$/, 'Order ID must be a number'),
});

/**
 * Generic validation middleware
 */
export const validate = <T extends z.ZodTypeAny>(schema: T) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      let data: any;

      // Validate based on request method
      switch (req.method) {
        case 'GET':
          data = req.query;
          break;
        case 'POST':
        case 'PUT':
        case 'PATCH':
          data = req.body;
          break;
        default:
          data = { ...req.query, ...req.body };
      }

      // Parse and validate data
      const validatedData = schema.parse(data);
      
      // Replace request data with validated data
      if (req.method === 'GET') {
        req.query = validatedData;
      } else {
        req.body = validatedData;
      }

      logger.debug('Request validation successful', {
        path: req.path,
        method: req.method,
        data: validatedData,
      });

      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors = error.errors.map(err => ({
          field: err.path.join('.'),
          message: err.message,
        }));

        logger.warn('Request validation failed', {
          path: req.path,
          method: req.method,
          errors,
        });

        return res.status(400).json({
          error: true,
          message: 'Validation failed',
          statusCode: 400,
          details: errors,
        });
      }

      logger.error('Validation middleware error', {
        error: error.message,
        path: req.path,
      });

      next(createError.internalServer('Validation error'));
    }
  };
};

/**
 * Validate case search request
 */
export const validateCaseSearch = validate(caseSearchSchema);

/**
 * Validate pagination parameters
 */
export const validatePagination = validate(paginationSchema);

/**
 * Validate case ID parameter
 */
export const validateCaseId = (req: Request, res: Response, next: NextFunction) => {
  try {
    const { caseId } = caseIdSchema.parse({ caseId: req.params.caseId });
    req.params.caseId = caseId;
    next();
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: true,
        message: 'Invalid case ID format',
        statusCode: 400,
      });
    }
    next(createError.internalServer('Validation error'));
  }
};

/**
 * Validate order ID parameter
 */
export const validateOrderId = (req: Request, res: Response, next: NextFunction) => {
  try {
    const { orderId } = orderIdSchema.parse({ orderId: req.params.orderId });
    req.params.orderId = orderId;
    next();
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: true,
        message: 'Invalid order ID format',
        statusCode: 400,
      });
    }
    next(createError.internalServer('Validation error'));
  }
};

/**
 * Validate both case ID and order ID parameters
 */
export const validateCaseAndOrderId = (req: Request, res: Response, next: NextFunction) => {
  try {
    const { caseId } = caseIdSchema.parse({ caseId: req.params.caseId });
    const { orderId } = orderIdSchema.parse({ orderId: req.params.orderId });
    
    req.params.caseId = caseId;
    req.params.orderId = orderId;
    next();
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: true,
        message: 'Invalid ID format',
        statusCode: 400,
      });
    }
    next(createError.internalServer('Validation error'));
  }
};

/**
 * Sanitize input data
 */
export const sanitizeInput = (req: Request, res: Response, next: NextFunction) => {
  const sanitize = (obj: any): any => {
    if (typeof obj !== 'object' || obj === null) {
      return obj;
    }

    if (Array.isArray(obj)) {
      return obj.map(sanitize);
    }

    const sanitized: any = {};
    for (const [key, value] of Object.entries(obj)) {
      if (typeof value === 'string') {
        sanitized[key] = value
          .trim()
          .replace(/[<>]/g, '')
          .replace(/[&]/g, '&amp;')
          .replace(/["]/g, '&quot;')
          .replace(/[']/g, '&#x27;')
          .replace(/[/]/g, '&#x2F;');
      } else {
        sanitized[key] = sanitize(value);
      }
    }

    return sanitized;
  };

  // Sanitize request body and query
  if (req.body) {
    req.body = sanitize(req.body);
  }
  if (req.query) {
    req.query = sanitize(req.query);
  }

  next();
};

/**
 * Validate content type for file uploads
 */
export const validateContentType = (allowedTypes: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const contentType = req.get('Content-Type');
    
    if (!contentType) {
      return res.status(400).json({
        error: true,
        message: 'Content-Type header is required',
        statusCode: 400,
      });
    }

    const isValidType = allowedTypes.some(type => 
      contentType.startsWith(type)
    );

    if (!isValidType) {
      return res.status(400).json({
        error: true,
        message: `Content-Type must be one of: ${allowedTypes.join(', ')}`,
        statusCode: 400,
      });
    }

    next();
  };
}; 