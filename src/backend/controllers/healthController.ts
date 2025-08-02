import { Request, Response } from 'express';
import { logger } from '../utils/logger';
import { checkDatabaseHealth } from '../config/database';
import { databaseService } from '../services/databaseService';
import { pdfDownloadService } from '../services/pdfDownloadService';
import { HTTP_STATUS } from '../config/constants';

/**
 * Health Controller
 */
export class HealthController {
  /**
   * Basic health check
   */
  public async healthCheck(req: Request, res: Response): Promise<void> {
    try {
      const uptime = process.uptime();
      const memoryUsage = process.memoryUsage();
      const cpuUsage = process.cpuUsage();

      const healthData = {
        status: 'OK',
        timestamp: new Date().toISOString(),
        uptime: Math.floor(uptime),
        environment: process.env.NODE_ENV || 'development',
        version: process.env.npm_package_version || '1.0.0',
        memory: {
          rss: Math.round(memoryUsage.rss / 1024 / 1024), // MB
          heapTotal: Math.round(memoryUsage.heapTotal / 1024 / 1024), // MB
          heapUsed: Math.round(memoryUsage.heapUsed / 1024 / 1024), // MB
          external: Math.round(memoryUsage.external / 1024 / 1024), // MB
        },
        cpu: {
          user: Math.round(cpuUsage.user / 1000), // ms
          system: Math.round(cpuUsage.system / 1000), // ms
        },
      };

      logger.debug('Health check requested', healthData);

      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'System is healthy',
        data: healthData,
      });
    } catch (error) {
      logger.error('Health check failed', { error: error.message });
      res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: 'System health check failed',
        error: error.message,
      });
    }
  }

  /**
   * Detailed health check with database and storage
   */
  public async detailedHealthCheck(req: Request, res: Response): Promise<void> {
    try {
      const startTime = Date.now();

      // Check database connectivity
      const databaseHealth = await checkDatabaseHealth();

      // Get database statistics
      let databaseStats = null;
      if (databaseHealth) {
        try {
          databaseStats = await databaseService.getDatabaseStats();
        } catch (error) {
          logger.warn('Failed to get database stats', { error: error.message });
        }
      }

      // Get storage statistics
      let storageStats = null;
      try {
        storageStats = pdfDownloadService.getStorageStats();
      } catch (error) {
        logger.warn('Failed to get storage stats', { error: error.message });
      }

      const responseTime = Date.now() - startTime;

      const healthData = {
        status: databaseHealth ? 'OK' : 'DEGRADED',
        timestamp: new Date().toISOString(),
        responseTime: `${responseTime}ms`,
        services: {
          database: {
            status: databaseHealth ? 'OK' : 'ERROR',
            connected: databaseHealth,
            stats: databaseStats,
          },
          storage: {
            status: storageStats ? 'OK' : 'ERROR',
            stats: storageStats,
          },
        },
        system: {
          uptime: Math.floor(process.uptime()),
          memory: {
            used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024), // MB
            total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024), // MB
          },
          environment: process.env.NODE_ENV || 'development',
        },
      };

      const statusCode = databaseHealth ? HTTP_STATUS.OK : HTTP_STATUS.SERVICE_UNAVAILABLE;

      logger.info('Detailed health check completed', {
        status: healthData.status,
        responseTime,
        databaseHealth,
      });

      res.status(statusCode).json({
        success: databaseHealth,
        message: databaseHealth ? 'All systems operational' : 'System has issues',
        data: healthData,
      });
    } catch (error) {
      logger.error('Detailed health check failed', { error: error.message });
      res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: 'Health check failed',
        error: error.message,
      });
    }
  }

  /**
   * Readiness check for load balancers
   */
  public async readinessCheck(req: Request, res: Response): Promise<void> {
    try {
      // Check if the application is ready to receive traffic
      const databaseHealth = await checkDatabaseHealth();

      if (!databaseHealth) {
        res.status(HTTP_STATUS.SERVICE_UNAVAILABLE).json({
          success: false,
          message: 'Application not ready',
          reason: 'Database connection failed',
        });
        return;
      }

      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Application is ready',
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      logger.error('Readiness check failed', { error: error.message });
      res.status(HTTP_STATUS.SERVICE_UNAVAILABLE).json({
        success: false,
        message: 'Application not ready',
        error: error.message,
      });
    }
  }

  /**
   * Liveness check for Kubernetes
   */
  public async livenessCheck(req: Request, res: Response): Promise<void> {
    try {
      // Simple check to see if the process is alive
      const uptime = process.uptime();
      const memoryUsage = process.memoryUsage();

      // Check if memory usage is reasonable (less than 1GB)
      const memoryUsageMB = memoryUsage.heapUsed / 1024 / 1024;
      const isHealthy = memoryUsageMB < 1024 && uptime > 0;

      if (!isHealthy) {
        res.status(HTTP_STATUS.SERVICE_UNAVAILABLE).json({
          success: false,
          message: 'Application is not healthy',
          data: {
            uptime: Math.floor(uptime),
            memoryUsageMB: Math.round(memoryUsageMB),
          },
        });
        return;
      }

      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Application is alive',
        timestamp: new Date().toISOString(),
        data: {
          uptime: Math.floor(uptime),
          memoryUsageMB: Math.round(memoryUsageMB),
        },
      });
    } catch (error) {
      logger.error('Liveness check failed', { error: error.message });
      res.status(HTTP_STATUS.SERVICE_UNAVAILABLE).json({
        success: false,
        message: 'Application is not alive',
        error: error.message,
      });
    }
  }

  /**
   * System information
   */
  public async systemInfo(req: Request, res: Response): Promise<void> {
    try {
      const os = require('os');

      const systemInfo = {
        platform: os.platform(),
        arch: os.arch(),
        nodeVersion: process.version,
        cpus: os.cpus().length,
        totalMemory: Math.round(os.totalmem() / 1024 / 1024 / 1024), // GB
        freeMemory: Math.round(os.freemem() / 1024 / 1024 / 1024), // GB
        uptime: Math.floor(os.uptime()),
        loadAverage: os.loadavg(),
        environment: process.env.NODE_ENV || 'development',
        pid: process.pid,
        port: process.env.PORT || 5000,
      };

      logger.info('System info requested');

      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'System information retrieved successfully',
        data: systemInfo,
      });
    } catch (error) {
      logger.error('System info failed', { error: error.message });
      res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: 'Failed to get system information',
        error: error.message,
      });
    }
  }
}

// Export controller instance
export const healthController = new HealthController(); 