import { logger } from '../utils/logger';
import { getPrismaClient } from '../config/database';
import { CaseDetails, OrderDetails } from './courtScraperService';
import { getClientIp, getUserAgent } from '../utils/helpers';

export interface QueryLogData {
  caseNumber?: string;
  caseType?: string;
  filingYear?: number;
  queryParams: any;
  responseData?: any;
  success: boolean;
  errorMessage?: string;
  ipAddress?: string;
  userAgent?: string;
}

export interface CaseSearchResult {
  id: number;
  caseNumber: string;
  caseType: string;
  filingYear: number;
  petitionerName?: string;
  respondentName?: string;
  filingDate?: Date;
  nextHearingDate?: Date;
  caseStatus?: string;
  createdAt: Date;
  updatedAt: Date;
  orders: OrderResult[];
}

export interface OrderResult {
  id: number;
  orderDate?: Date;
  orderType?: string;
  pdfUrl?: string;
  pdfFilename?: string;
  createdAt: Date;
}

export interface QueryHistoryResult {
  id: number;
  caseNumber?: string;
  caseType?: string;
  filingYear?: number;
  success: boolean;
  errorMessage?: string;
  createdAt: Date;
}

/**
 * Database Service for handling all database operations
 */
export class DatabaseService {
  /**
   * Save case details to database
   */
  public async saveCase(caseDetails: CaseDetails): Promise<number> {
    try {
      const prisma = getPrismaClient();

      // Check if case already exists
      const existingCase = await prisma.case.findFirst({
        where: {
          caseNumber: caseDetails.caseNumber,
          caseType: caseDetails.caseType,
          filingYear: caseDetails.filingYear,
        },
      });

      if (existingCase) {
        // Update existing case
        const updatedCase = await prisma.case.update({
          where: { id: existingCase.id },
          data: {
            petitionerName: caseDetails.petitionerName,
            respondentName: caseDetails.respondentName,
            filingDate: caseDetails.filingDate,
            nextHearingDate: caseDetails.nextHearingDate,
            caseStatus: caseDetails.caseStatus,
            updatedAt: new Date(),
          },
        });

        // Update orders
        await this.updateOrders(updatedCase.id, caseDetails.orders);

        logger.info('Case updated in database', { caseId: updatedCase.id });
        return updatedCase.id;
      } else {
        // Create new case
        const newCase = await prisma.case.create({
          data: {
            caseNumber: caseDetails.caseNumber,
            caseType: caseDetails.caseType,
            filingYear: caseDetails.filingYear,
            petitionerName: caseDetails.petitionerName,
            respondentName: caseDetails.respondentName,
            filingDate: caseDetails.filingDate,
            nextHearingDate: caseDetails.nextHearingDate,
            caseStatus: caseDetails.caseStatus,
          },
        });

        // Create orders
        await this.createOrders(newCase.id, caseDetails.orders);

        logger.info('Case created in database', { caseId: newCase.id });
        return newCase.id;
      }
    } catch (error) {
      logger.error('Failed to save case to database', { error: error.message });
      throw error;
    }
  }

  /**
   * Update orders for a case
   */
  private async updateOrders(caseId: number, orders: OrderDetails[]): Promise<void> {
    try {
      const prisma = getPrismaClient();

      // Get existing orders
      const existingOrders = await prisma.order.findMany({
        where: { caseId },
      });

      // Create a map of existing orders by date and type
      const existingOrdersMap = new Map();
      existingOrders.forEach(order => {
        const key = `${order.orderDate?.toISOString()}_${order.orderType}`;
        existingOrdersMap.set(key, order);
      });

      // Process new orders
      for (const order of orders) {
        const key = `${order.orderDate?.toISOString()}_${order.orderType}`;
        
        if (!existingOrdersMap.has(key)) {
          // Create new order
          await prisma.order.create({
            data: {
              caseId,
              orderDate: order.orderDate,
              orderType: order.orderType,
              pdfUrl: order.pdfUrl,
              pdfFilename: order.pdfFilename,
            },
          });
        }
      }

      logger.info('Orders updated for case', { caseId });
    } catch (error) {
      logger.error('Failed to update orders', { error: error.message, caseId });
      throw error;
    }
  }

  /**
   * Create orders for a case
   */
  private async createOrders(caseId: number, orders: OrderDetails[]): Promise<void> {
    try {
      const prisma = getPrismaClient();

      for (const order of orders) {
        await prisma.order.create({
          data: {
            caseId,
            orderDate: order.orderDate,
            orderType: order.orderType,
            pdfUrl: order.pdfUrl,
            pdfFilename: order.pdfFilename,
          },
        });
      }

      logger.info('Orders created for case', { caseId, orderCount: orders.length });
    } catch (error) {
      logger.error('Failed to create orders', { error: error.message, caseId });
      throw error;
    }
  }

  /**
   * Get case by ID with orders
   */
  public async getCaseById(caseId: number): Promise<CaseSearchResult | null> {
    try {
      const prisma = getPrismaClient();

      const caseData = await prisma.case.findUnique({
        where: { id: caseId },
        include: {
          orders: {
            orderBy: { orderDate: 'desc' },
          },
        },
      });

      if (!caseData) {
        return null;
      }

      return {
        id: caseData.id,
        caseNumber: caseData.caseNumber,
        caseType: caseData.caseType,
        filingYear: caseData.filingYear,
        petitionerName: caseData.petitionerName || undefined,
        respondentName: caseData.respondentName || undefined,
        filingDate: caseData.filingDate || undefined,
        nextHearingDate: caseData.nextHearingDate || undefined,
        caseStatus: caseData.caseStatus || undefined,
        createdAt: caseData.createdAt,
        updatedAt: caseData.updatedAt,
        orders: caseData.orders.map(order => ({
          id: order.id,
          orderDate: order.orderDate || undefined,
          orderType: order.orderType || undefined,
          pdfUrl: order.pdfUrl || undefined,
          pdfFilename: order.pdfFilename || undefined,
          createdAt: order.createdAt,
        })),
      };
    } catch (error) {
      logger.error('Failed to get case by ID', { error: error.message, caseId });
      throw error;
    }
  }

  /**
   * Get case by search parameters
   */
  public async getCaseBySearch(
    caseNumber: string,
    caseType: string,
    filingYear: number
  ): Promise<CaseSearchResult | null> {
    try {
      const prisma = getPrismaClient();

      const caseData = await prisma.case.findFirst({
        where: {
          caseNumber,
          caseType,
          filingYear,
        },
        include: {
          orders: {
            orderBy: { orderDate: 'desc' },
          },
        },
      });

      if (!caseData) {
        return null;
      }

      return {
        id: caseData.id,
        caseNumber: caseData.caseNumber,
        caseType: caseData.caseType,
        filingYear: caseData.filingYear,
        petitionerName: caseData.petitionerName || undefined,
        respondentName: caseData.respondentName || undefined,
        filingDate: caseData.filingDate || undefined,
        nextHearingDate: caseData.nextHearingDate || undefined,
        caseStatus: caseData.caseStatus || undefined,
        createdAt: caseData.createdAt,
        updatedAt: caseData.updatedAt,
        orders: caseData.orders.map(order => ({
          id: order.id,
          orderDate: order.orderDate || undefined,
          orderType: order.orderType || undefined,
          pdfUrl: order.pdfUrl || undefined,
          pdfFilename: order.pdfFilename || undefined,
          createdAt: order.createdAt,
        })),
      };
    } catch (error) {
      logger.error('Failed to get case by search', { error: error.message });
      throw error;
    }
  }

  /**
   * Log query to database
   */
  public async logQuery(logData: QueryLogData): Promise<void> {
    try {
      const prisma = getPrismaClient();

      await prisma.queryLog.create({
        data: {
          caseNumber: logData.caseNumber,
          caseType: logData.caseType,
          filingYear: logData.filingYear,
          queryParams: logData.queryParams,
          responseData: logData.responseData,
          success: logData.success,
          errorMessage: logData.errorMessage,
          ipAddress: logData.ipAddress,
          userAgent: logData.userAgent,
        },
      });

      logger.debug('Query logged to database', { success: logData.success });
    } catch (error) {
      logger.error('Failed to log query', { error: error.message });
      // Don't throw error as this is not critical
    }
  }

  /**
   * Get query history with pagination
   */
  public async getQueryHistory(
    page: number = 1,
    limit: number = 10
  ): Promise<{ data: QueryHistoryResult[]; total: number; page: number; limit: number }> {
    try {
      const prisma = getPrismaClient();

      const skip = (page - 1) * limit;

      const [data, total] = await Promise.all([
        prisma.queryLog.findMany({
          select: {
            id: true,
            caseNumber: true,
            caseType: true,
            filingYear: true,
            success: true,
            errorMessage: true,
            createdAt: true,
          },
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit,
        }),
        prisma.queryLog.count(),
      ]);

      return {
        data: data.map(log => ({
          id: log.id,
          caseNumber: log.caseNumber || undefined,
          caseType: log.caseType || undefined,
          filingYear: log.filingYear || undefined,
          success: log.success,
          errorMessage: log.errorMessage || undefined,
          createdAt: log.createdAt,
        })),
        total,
        page,
        limit,
      };
    } catch (error) {
      logger.error('Failed to get query history', { error: error.message });
      throw error;
    }
  }

  /**
   * Get database statistics
   */
  public async getDatabaseStats(): Promise<{
    totalCases: number;
    totalOrders: number;
    totalQueries: number;
    successfulQueries: number;
    failedQueries: number;
  }> {
    try {
      const prisma = getPrismaClient();

      const [totalCases, totalOrders, totalQueries, successfulQueries, failedQueries] = await Promise.all([
        prisma.case.count(),
        prisma.order.count(),
        prisma.queryLog.count(),
        prisma.queryLog.count({ where: { success: true } }),
        prisma.queryLog.count({ where: { success: false } }),
      ]);

      return {
        totalCases,
        totalOrders,
        totalQueries,
        successfulQueries,
        failedQueries,
      };
    } catch (error) {
      logger.error('Failed to get database stats', { error: error.message });
      throw error;
    }
  }

  /**
   * Clean up old query logs
   */
  public async cleanupOldQueryLogs(daysToKeep: number = 30): Promise<number> {
    try {
      const prisma = getPrismaClient();
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

      const result = await prisma.queryLog.deleteMany({
        where: {
          createdAt: {
            lt: cutoffDate,
          },
        },
      });

      if (result.count > 0) {
        logger.info('Cleaned up old query logs', { deletedCount: result.count });
      }

      return result.count;
    } catch (error) {
      logger.error('Failed to cleanup old query logs', { error: error.message });
      return 0;
    }
  }
}

// Export singleton instance
export const databaseService = new DatabaseService(); 