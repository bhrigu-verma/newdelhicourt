import { Router } from 'express';
import { caseController } from '../controllers/caseController';
import { 
  validateCaseSearch, 
  validatePagination, 
  validateCaseId, 
  validateOrderId, 
  validateCaseAndOrderId,
  sanitizeInput 
} from '../middleware/validation';
import { 
  caseSearchRateLimiter, 
  pdfDownloadRateLimiter 
} from '../middleware/rateLimiter';
import { asyncHandler } from '../middleware/errorHandler';
import { logger } from '../utils/logger';

const router = Router();

/**
 * @route POST /api/cases/search
 * @desc Search for case details
 * @access Public
 */
router.post(
  '/search',
  sanitizeInput,
  validateCaseSearch,
  caseSearchRateLimiter,
  asyncHandler(async (req, res) => {
    logger.info('Case search route accessed', {
      caseType: req.body.caseType,
      caseNumber: req.body.caseNumber,
      filingYear: req.body.filingYear,
    });
    await caseController.searchCase(req, res);
  })
);

/**
 * @route GET /api/cases/:caseId
 * @desc Get case by ID
 * @access Public
 */
router.get(
  '/:caseId',
  validateCaseId,
  asyncHandler(async (req, res) => {
    logger.info('Get case by ID route accessed', { caseId: req.params.caseId });
    await caseController.getCaseById(req, res);
  })
);

/**
 * @route GET /api/cases/:caseId/orders/:orderId/download
 * @desc Download PDF for specific order
 * @access Public
 */
router.get(
  '/:caseId/orders/:orderId/download',
  validateCaseAndOrderId,
  pdfDownloadRateLimiter,
  asyncHandler(async (req, res) => {
    logger.info('PDF download route accessed', {
      caseId: req.params.caseId,
      orderId: req.params.orderId,
    });
    await caseController.downloadPDF(req, res);
  })
);

/**
 * @route GET /api/cases/history
 * @desc Get query history with pagination
 * @access Public
 */
router.get(
  '/history',
  validatePagination,
  asyncHandler(async (req, res) => {
    logger.info('Query history route accessed', {
      page: req.query.page,
      limit: req.query.limit,
    });
    await caseController.getQueryHistory(req, res);
  })
);

/**
 * @route GET /api/cases/stats/database
 * @desc Get database statistics
 * @access Public
 */
router.get(
  '/stats/database',
  asyncHandler(async (req, res) => {
    logger.info('Database stats route accessed');
    await caseController.getDatabaseStats(req, res);
  })
);

/**
 * @route GET /api/cases/stats/storage
 * @desc Get storage statistics
 * @access Public
 */
router.get(
  '/stats/storage',
  asyncHandler(async (req, res) => {
    logger.info('Storage stats route accessed');
    await caseController.getStorageStats(req, res);
  })
);

/**
 * @route POST /api/cases/cleanup
 * @desc Cleanup old files
 * @access Public
 */
router.post(
  '/cleanup',
  asyncHandler(async (req, res) => {
    logger.info('Cleanup route accessed', { maxAge: req.query.maxAge });
    await caseController.cleanupOldFiles(req, res);
  })
);

export default router; 