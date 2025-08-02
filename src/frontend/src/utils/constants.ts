// API endpoints
export const API_ENDPOINTS = {
  CASES: {
    SEARCH: '/api/cases/search',
    HISTORY: '/api/cases/history',
    STATS: {
      DATABASE: '/api/cases/stats/database',
      STORAGE: '/api/cases/stats/storage',
    },
  },
  HEALTH: {
    CHECK: '/api/health',
    DETAILED: '/api/health/detailed',
    SYSTEM: '/api/health/system',
  },
} as const;

// Case types for Delhi High Court
export const CASE_TYPES = [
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
] as const;

// Filing years (current year + 10 years back)
export const FILING_YEARS = (() => {
  const currentYear = new Date().getFullYear();
  const years = [];
  for (let year = currentYear; year >= currentYear - 10; year--) {
    years.push(year);
  }
  return years;
})();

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

// Error messages
export const ERROR_MESSAGES = {
  INVALID_CASE_NUMBER: 'Invalid case number format',
  INVALID_CASE_TYPE: 'Invalid case type',
  INVALID_FILING_YEAR: 'Invalid filing year',
  CASE_NOT_FOUND: 'Case not found',
  COURT_UNAVAILABLE: 'Court website is currently unavailable',
  CAPTCHA_REQUIRED: 'CAPTCHA verification required',
  NETWORK_ERROR: 'Network error occurred',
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

// App configuration
export const APP_CONFIG = {
  NAME: 'Court Data Fetcher',
  VERSION: '1.0.0',
  DESCRIPTION: 'A comprehensive web application for fetching and displaying case information from Indian courts',
  COURT_NAME: 'Delhi High Court',
  COURT_URL: 'https://delhihighcourt.nic.in',
} as const;

// Pagination
export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
} as const;

// File size formatting
export const FILE_SIZE_UNITS = ['B', 'KB', 'MB', 'GB', 'TB'] as const;

// Date formatting
export const DATE_FORMATS = {
  DISPLAY: 'dd MMM yyyy',
  API: 'yyyy-MM-dd',
  FULL: 'dd MMM yyyy HH:mm',
} as const; 