import { Router } from 'express';
import { healthController } from '../controllers/healthController';
import { asyncHandler } from '../middleware/errorHandler';
import { logger } from '../utils/logger';

const router = Router();

/**
 * @route GET /api/health
 * @desc Basic health check
 * @access Public
 */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    logger.debug('Basic health check requested');
    await healthController.healthCheck(req, res);
  })
);

/**
 * @route GET /api/health/detailed
 * @desc Detailed health check with database and storage
 * @access Public
 */
router.get(
  '/detailed',
  asyncHandler(async (req, res) => {
    logger.info('Detailed health check requested');
    await healthController.detailedHealthCheck(req, res);
  })
);

/**
 * @route GET /api/health/ready
 * @desc Readiness check for load balancers
 * @access Public
 */
router.get(
  '/ready',
  asyncHandler(async (req, res) => {
    logger.debug('Readiness check requested');
    await healthController.readinessCheck(req, res);
  })
);

/**
 * @route GET /api/health/live
 * @desc Liveness check for Kubernetes
 * @access Public
 */
router.get(
  '/live',
  asyncHandler(async (req, res) => {
    logger.debug('Liveness check requested');
    await healthController.livenessCheck(req, res);
  })
);

/**
 * @route GET /api/health/system
 * @desc Get system information
 * @access Public
 */
router.get(
  '/system',
  asyncHandler(async (req, res) => {
    logger.info('System info requested');
    await healthController.systemInfo(req, res);
  })
);

export default router; 