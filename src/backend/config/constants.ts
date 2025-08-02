// Application constants
export const APP_CONFIG = {
  NAME: 'Court Data Fetcher',
  VERSION: '1.0.0',
  DESCRIPTION: 'A comprehensive web application for fetching and displaying case information from Indian courts',
} as const;

// Court configuration
export const COURT_CONFIG = {
  DELHI_HIGH_COURT: {
    NAME: 'Delhi High Court',
    BASE_URL: 'https://delhihighcourt.nic.in',
    SEARCH_URL: 'https://delhihighcourt.nic.in/case-status',
    CASE_TYPES: [
      'CRL.M.C.',
      'CRL.A.',
      'CRL.REV.P.',
      'CRL.L.P.',
      'CRL.M.A.',
      'CRL.MISC.',
      'CRL.REF.',
      'CRL.REV.',
      'CRL.APPEAL',
      'CRL.PET.',
      'CRL.W.P.',
      'CRL.S.B.',
      'CRL.S.A.',
      'CRL.S.P.',
      'CRL.S.R.',
      'CRL.S.T.',
      'CRL.S.U.',
      'CRL.S.V.',
      'CRL.S.W.',
      'CRL.S.X.',
      'CRL.S.Y.',
      'CRL.S.Z.',
    ],
  },
} as const;

// API endpoints
export const API_ENDPOINTS = {
  CASES: {
    SEARCH: '/api/cases/search',
    HISTORY: '/api/cases/history',
    DOWNLOAD: '/api/cases/:caseId/orders/:orderId/download',
  },
  HEALTH: {
    CHECK: '/api/health',
  },
} as const;

// HTTP status codes
export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
} as const;

// Error messages
export const ERROR_MESSAGES = {
  INVALID_CASE_NUMBER: 'Invalid case number format',
  INVALID_CASE_TYPE: 'Invalid case type',
  INVALID_FILING_YEAR: 'Invalid filing year',
  CASE_NOT_FOUND: 'Case not found',
  COURT_UNAVAILABLE: 'Court website is currently unavailable',
  CAPTCHA_REQUIRED: 'CAPTCHA verification required',
  NETWORK_ERROR: 'Network error occurred',
  DATABASE_ERROR: 'Database error occurred',
  PDF_DOWNLOAD_ERROR: 'Failed to download PDF',
  RATE_LIMIT_EXCEEDED: 'Rate limit exceeded',
  VALIDATION_ERROR: 'Validation error',
  INTERNAL_ERROR: 'Internal server error',
} as const;

// Success messages
export const SUCCESS_MESSAGES = {
  CASE_FOUND: 'Case found successfully',
  PDF_DOWNLOADED: 'PDF downloaded successfully',
  SEARCH_COMPLETED: 'Search completed successfully',
} as const;

// Validation rules
export const VALIDATION_RULES = {
  CASE_NUMBER: {
    MIN_LENGTH: 1,
    MAX_LENGTH: 50,
    PATTERN: /^[A-Za-z0-9\/\-\.]+$/,
  },
  CASE_TYPE: {
    MIN_LENGTH: 1,
    MAX_LENGTH: 100,
  },
  FILING_YEAR: {
    MIN: 1900,
    MAX: new Date().getFullYear() + 1,
  },
} as const;

// Rate limiting configuration
export const RATE_LIMIT_CONFIG = {
  WINDOW_MS: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'), // 15 minutes
  MAX_REQUESTS: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100'),
} as const;

// File upload configuration
export const FILE_CONFIG = {
  PDF: {
    MAX_SIZE: parseInt(process.env.MAX_FILE_SIZE || '10485760'), // 10MB
    ALLOWED_TYPES: ['application/pdf'],
    STORAGE_PATH: process.env.PDF_STORAGE_PATH || './uploads/pdfs',
  },
} as const;

// Logging configuration
export const LOG_CONFIG = {
  LEVEL: process.env.LOG_LEVEL || 'info',
  FILE: process.env.LOG_FILE || 'logs/app.log',
  MAX_SIZE: '20m',
  MAX_FILES: 5,
} as const;

// CAPTCHA configuration
export const CAPTCHA_CONFIG = {
  API_KEY: process.env.CAPTCHA_API_KEY,
  SERVICE_URL: process.env.CAPTCHA_SERVICE_URL || 'http://2captcha.com',
  TIMEOUT: 30000, // 30 seconds
  MAX_ATTEMPTS: 3,
} as const;

// Scraping configuration
export const SCRAPING_CONFIG = {
  TIMEOUT: 30000, // 30 seconds
  RETRY_ATTEMPTS: 3,
  DELAY_BETWEEN_REQUESTS: 2000, // 2 seconds
  USER_AGENTS: [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
  ],
} as const;

// Database configuration
export const DATABASE_CONFIG = {
  CONNECTION_TIMEOUT: 10000, // 10 seconds
  QUERY_TIMEOUT: 30000, // 30 seconds
  POOL_SIZE: 10,
} as const; 