import { Request, Response } from 'express';
import { logger } from '../utils/logger';
import { courtScraperService } from '../services/courtScraperService';
import { databaseService } from '../services/databaseService';
import { pdfDownloadService } from '../services/pdfDownloadService';
import { getClientIp, getUserAgent } from '../utils/helpers';
import { createError } from '../middleware/errorHandler';
import { HTTP_STATUS, SUCCESS_MESSAGES, ERROR_MESSAGES } from '../config/constants';

/**
 * Case Controller
 */
export class CaseController {
  /**
   * Search for case details
   */
  public async searchCase(req: Request, res: Response): Promise<void> {
    try {
      const { caseType, caseNumber, filingYear } = req.body;
      const clientIp = getClientIp(req);
      const userAgent = getUserAgent(req);

      logger.info('Case search request received', {
        caseType,
        caseNumber,
        filingYear,
        clientIp,
      });

      // Check if case exists in database first
      const existingCase = await databaseService.getCaseBySearch(
        caseNumber,
        caseType,
        filingYear
      );

      if (existingCase) {
        logger.info('Case found in database', { caseId: existingCase.id });

        // Log successful query
        await databaseService.logQuery({
          caseNumber,
          caseType,
          filingYear,
          queryParams: req.body,
          responseData: existingCase,
          success: true,
          ipAddress: clientIp,
          userAgent,
        });

        res.status(HTTP_STATUS.OK).json({
          success: true,
          message: SUCCESS_MESSAGES.CASE_FOUND,
          data: existingCase,
        });
        return;
      }

      // If not in database, scrape from court website
      logger.info('Case not found in database, scraping from court website');

      const scrapingResult = await courtScraperService.searchCase({
        caseType,
        caseNumber,
        filingYear,
      });

      if (!scrapingResult.success) {
        // Log failed query
        await databaseService.logQuery({
          caseNumber,
          caseType,
          filingYear,
          queryParams: req.body,
          success: false,
          errorMessage: scrapingResult.error,
          ipAddress: clientIp,
          userAgent,
        });

        if (scrapingResult.captchaRequired) {
          res.status(HTTP_STATUS.UNPROCESSABLE_ENTITY).json({
            success: false,
            message: ERROR_MESSAGES.CAPTCHA_REQUIRED,
            captchaRequired: true,
          });
        } else {
          res.status(HTTP_STATUS.NOT_FOUND).json({
            success: false,
            message: scrapingResult.error || ERROR_MESSAGES.CASE_NOT_FOUND,
          });
        }
        return;
      }

      // Save case to database
      const caseId = await databaseService.saveCase(scrapingResult.data!);

      // Get the saved case with orders
      const savedCase = await databaseService.getCaseById(caseId);

      // Log successful query
      await databaseService.logQuery({
        caseNumber,
        caseType,
        filingYear,
        queryParams: req.body,
        responseData: savedCase,
        success: true,
        ipAddress: clientIp,
        userAgent,
      });

      logger.info('Case search completed successfully', { caseId });

      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: SUCCESS_MESSAGES.CASE_FOUND,
        data: savedCase,
      });
    } catch (error) {
      logger.error('Case search failed', { error: error.message });

      // Log failed query
      await databaseService.logQuery({
        caseNumber: req.body.caseNumber,
        caseType: req.body.caseType,
        filingYear: req.body.filingYear,
        queryParams: req.body,
        success: false,
        errorMessage: error.message,
        ipAddress: getClientIp(req),
        userAgent: getUserAgent(req),
      });

      res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: ERROR_MESSAGES.INTERNAL_ERROR,
      });
    }
  }

  /**
   * Get case by ID
   */
  public async getCaseById(req: Request, res: Response): Promise<void> {
    try {
      const caseId = parseInt(req.params.caseId);

      logger.info('Get case by ID request', { caseId });

      const caseData = await databaseService.getCaseById(caseId);

      if (!caseData) {
        res.status(HTTP_STATUS.NOT_FOUND).json({
          success: false,
          message: ERROR_MESSAGES.CASE_NOT_FOUND,
        });
        return;
      }

      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: SUCCESS_MESSAGES.CASE_FOUND,
        data: caseData,
      });
    } catch (error) {
      logger.error('Get case by ID failed', { error: error.message });
      res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: ERROR_MESSAGES.INTERNAL_ERROR,
      });
    }
  }

  /**
   * Download PDF
   */
  public async downloadPDF(req: Request, res: Response): Promise<void> {
    try {
      const caseId = parseInt(req.params.caseId);
      const orderId = parseInt(req.params.orderId);

      logger.info('PDF download request', { caseId, orderId });

      // Get case and order details
      const caseData = await databaseService.getCaseById(caseId);
      if (!caseData) {
        res.status(HTTP_STATUS.NOT_FOUND).json({
          success: false,
          message: ERROR_MESSAGES.CASE_NOT_FOUND,
        });
        return;
      }

      const order = caseData.orders.find(o => o.id === orderId);
      if (!order) {
        res.status(HTTP_STATUS.NOT_FOUND).json({
          success: false,
          message: 'Order not found',
        });
        return;
      }

      // Check if PDF already exists locally
      if (order.pdfFilename && pdfDownloadService.fileExists(order.pdfFilename)) {
        const filePath = pdfDownloadService.getPDFPath(order.pdfFilename);
        const stats = pdfDownloadService.getFileStats(order.pdfFilename);

        if (stats) {
          res.setHeader('Content-Type', 'application/pdf');
          res.setHeader('Content-Disposition', `attachment; filename="${order.pdfFilename}"`);
          res.setHeader('Content-Length', stats.size.toString());

          // Stream the file
          const fs = require('fs');
          const fileStream = fs.createReadStream(filePath);
          fileStream.pipe(res);

          logger.info('PDF served from local storage', { filename: order.pdfFilename });
          return;
        }
      }

      // If PDF doesn't exist locally and we have a URL, download it
      if (order.pdfUrl && order.pdfUrl.startsWith('http')) {
        logger.info('Downloading PDF from URL', { url: order.pdfUrl });

        const downloadResult = await pdfDownloadService.downloadPDF(
          order.pdfUrl,
          caseId,
          orderId
        );

        if (downloadResult.success && downloadResult.filename) {
          const filePath = pdfDownloadService.getPDFPath(downloadResult.filename);
          const stats = pdfDownloadService.getFileStats(downloadResult.filename);

          if (stats) {
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', `attachment; filename="${downloadResult.filename}"`);
            res.setHeader('Content-Length', stats.size.toString());

            // Stream the file
            const fs = require('fs');
            const fileStream = fs.createReadStream(filePath);
            fileStream.pipe(res);

            logger.info('PDF downloaded and served', { filename: downloadResult.filename });
            return;
          }
        } else {
          logger.error('PDF download failed', { error: downloadResult.error });
          res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
            success: false,
            message: ERROR_MESSAGES.PDF_DOWNLOAD_ERROR,
          });
          return;
        }
      }

      // If no PDF URL or download failed
      res.status(HTTP_STATUS.NOT_FOUND).json({
        success: false,
        message: 'PDF not available for download',
      });
    } catch (error) {
      logger.error('PDF download failed', { error: error.message });
      res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: ERROR_MESSAGES.PDF_DOWNLOAD_ERROR,
      });
    }
  }

  /**
   * Get query history
   */
  public async getQueryHistory(req: Request, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;

      logger.info('Get query history request', { page, limit });

      const history = await databaseService.getQueryHistory(page, limit);

      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Query history retrieved successfully',
        data: history,
      });
    } catch (error) {
      logger.error('Get query history failed', { error: error.message });
      res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: ERROR_MESSAGES.INTERNAL_ERROR,
      });
    }
  }

  /**
   * Get database statistics
   */
  public async getDatabaseStats(req: Request, res: Response): Promise<void> {
    try {
      logger.info('Get database stats request');

      const stats = await databaseService.getDatabaseStats();

      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Database statistics retrieved successfully',
        data: stats,
      });
    } catch (error) {
      logger.error('Get database stats failed', { error: error.message });
      res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: ERROR_MESSAGES.INTERNAL_ERROR,
      });
    }
  }

  /**
   * Get storage statistics
   */
  public async getStorageStats(req: Request, res: Response): Promise<void> {
    try {
      logger.info('Get storage stats request');

      const stats = pdfDownloadService.getStorageStats();

      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Storage statistics retrieved successfully',
        data: stats,
      });
    } catch (error) {
      logger.error('Get storage stats failed', { error: error.message });
      res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: ERROR_MESSAGES.INTERNAL_ERROR,
      });
    }
  }

  /**
   * Cleanup old files
   */
  public async cleanupOldFiles(req: Request, res: Response): Promise<void> {
    try {
      const maxAge = parseInt(req.query.maxAge as string) || 30 * 24 * 60 * 60 * 1000; // 30 days

      logger.info('Cleanup old files request', { maxAge });

      const deletedCount = await pdfDownloadService.cleanupOldFiles(maxAge);

      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Cleanup completed successfully',
        data: { deletedCount },
      });
    } catch (error) {
      logger.error('Cleanup old files failed', { error: error.message });
      res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: ERROR_MESSAGES.INTERNAL_ERROR,
      });
    }
  }
}

// Export controller instance
export const caseController = new CaseController(); 