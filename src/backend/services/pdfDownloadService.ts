import axios from 'axios';
import fs from 'fs';
import path from 'path';
import { logger } from '../utils/logger';
import { FILE_CONFIG } from '../config/constants';
import { getPrismaClient } from '../config/database';
import { extractFilenameFromUrl, generateUniqueId, formatBytes } from '../utils/helpers';

export interface DownloadResult {
  success: boolean;
  filePath?: string;
  filename?: string;
  size?: number;
  error?: string;
}

export interface DownloadOptions {
  timeout?: number;
  retries?: number;
  validateContentType?: boolean;
}

/**
 * PDF Download Service
 */
export class PDFDownloadService {
  private uploadDir: string;

  constructor() {
    this.uploadDir = FILE_CONFIG.PDF.STORAGE_PATH;
    this.ensureUploadDirectory();
  }

  /**
   * Ensure upload directory exists
   */
  private ensureUploadDirectory(): void {
    try {
      if (!fs.existsSync(this.uploadDir)) {
        fs.mkdirSync(this.uploadDir, { recursive: true });
        logger.info('Created upload directory', { path: this.uploadDir });
      }
    } catch (error) {
      logger.error('Failed to create upload directory', { error: error.message });
      throw error;
    }
  }

  /**
   * Download PDF from URL
   */
  public async downloadPDF(
    url: string,
    caseId: number,
    orderId: number,
    options: DownloadOptions = {}
  ): Promise<DownloadResult> {
    const {
      timeout = 30000,
      retries = 3,
      validateContentType = true,
    } = options;

    try {
      logger.info('Starting PDF download', { url, caseId, orderId });

      // Validate URL
      if (!this.isValidUrl(url)) {
        throw new Error('Invalid URL provided');
      }

      // Download the file
      const response = await this.downloadFile(url, timeout, retries);

      // Validate content type
      if (validateContentType) {
        const contentType = response.headers['content-type'];
        if (!this.isValidPDFContentType(contentType)) {
          throw new Error('Invalid content type - not a PDF');
        }
      }

      // Validate file size
      const contentLength = parseInt(response.headers['content-length'] || '0');
      if (contentLength > FILE_CONFIG.PDF.MAX_SIZE) {
        throw new Error(`File size exceeds maximum limit of ${formatBytes(FILE_CONFIG.PDF.MAX_SIZE)}`);
      }

      // Generate filename
      const originalFilename = extractFilenameFromUrl(url);
      const filename = this.generateFilename(originalFilename, caseId, orderId);
      const filePath = path.join(this.uploadDir, filename);

      // Save file
      await this.saveFile(response.data, filePath);

      // Get file stats
      const stats = fs.statSync(filePath);
      const fileSize = stats.size;

      logger.info('PDF downloaded successfully', {
        url,
        filename,
        size: formatBytes(fileSize),
        caseId,
        orderId,
      });

      // Update database record
      await this.updateOrderRecord(orderId, filename, filePath, fileSize);

      return {
        success: true,
        filePath,
        filename,
        size: fileSize,
      };
    } catch (error) {
      logger.error('PDF download failed', {
        url,
        caseId,
        orderId,
        error: error.message,
      });

      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Download file with retries
   */
  private async downloadFile(url: string, timeout: number, retries: number): Promise<any> {
    let lastError: Error;

    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        const response = await axios.get(url, {
          responseType: 'arraybuffer',
          timeout,
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
            'Accept': 'application/pdf,application/octet-stream,*/*',
            'Accept-Language': 'en-US,en;q=0.9',
            'Cache-Control': 'no-cache',
          },
          validateStatus: (status) => status === 200,
        });

        return response;
      } catch (error) {
        lastError = error as Error;
        logger.warn(`Download attempt ${attempt} failed`, {
          url,
          error: error.message,
        });

        if (attempt === retries) {
          throw lastError;
        }

        // Wait before retry
        await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
      }
    }

    throw lastError!;
  }

  /**
   * Save file to disk
   */
  private async saveFile(data: Buffer, filePath: string): Promise<void> {
    return new Promise((resolve, reject) => {
      fs.writeFile(filePath, data, (error) => {
        if (error) {
          reject(error);
        } else {
          resolve();
        }
      });
    });
  }

  /**
   * Generate unique filename
   */
  private generateFilename(originalFilename: string, caseId: number, orderId: number): string {
    const timestamp = Date.now();
    const uniqueId = generateUniqueId();
    const extension = path.extname(originalFilename) || '.pdf';
    const baseName = path.basename(originalFilename, extension);
    
    return `${caseId}_${orderId}_${baseName}_${timestamp}_${uniqueId}${extension}`;
  }

  /**
   * Validate URL
   */
  private isValidUrl(url: string): boolean {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Validate PDF content type
   */
  private isValidPDFContentType(contentType: string | undefined): boolean {
    if (!contentType) return false;

    const validTypes = [
      'application/pdf',
      'application/octet-stream',
      'binary/octet-stream',
    ];

    return validTypes.some(type => contentType.toLowerCase().includes(type));
  }

  /**
   * Update order record in database
   */
  private async updateOrderRecord(
    orderId: number,
    filename: string,
    filePath: string,
    fileSize: number
  ): Promise<void> {
    try {
      const prisma = getPrismaClient();
      
      await prisma.order.update({
        where: { id: orderId },
        data: {
          pdfFilename: filename,
          pdfUrl: filePath, // Store local path
        },
      });

      logger.info('Order record updated', { orderId, filename });
    } catch (error) {
      logger.error('Failed to update order record', {
        orderId,
        error: error.message,
      });
      // Don't throw error as the file was downloaded successfully
    }
  }

  /**
   * Get PDF file path
   */
  public getPDFPath(filename: string): string {
    return path.join(this.uploadDir, filename);
  }

  /**
   * Check if PDF file exists
   */
  public fileExists(filename: string): boolean {
    const filePath = this.getPDFPath(filename);
    return fs.existsSync(filePath);
  }

  /**
   * Get file stats
   */
  public getFileStats(filename: string): fs.Stats | null {
    try {
      const filePath = this.getPDFPath(filename);
      return fs.statSync(filePath);
    } catch {
      return null;
    }
  }

  /**
   * Delete PDF file
   */
  public async deletePDF(filename: string): Promise<boolean> {
    try {
      const filePath = this.getPDFPath(filename);
      
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        logger.info('PDF file deleted', { filename });
        return true;
      }
      
      return false;
    } catch (error) {
      logger.error('Failed to delete PDF file', { filename, error: error.message });
      return false;
    }
  }

  /**
   * Clean up old files
   */
  public async cleanupOldFiles(maxAge: number = 30 * 24 * 60 * 60 * 1000): Promise<number> {
    try {
      const files = fs.readdirSync(this.uploadDir);
      const now = Date.now();
      let deletedCount = 0;

      for (const file of files) {
        const filePath = path.join(this.uploadDir, file);
        const stats = fs.statSync(filePath);

        if (now - stats.mtime.getTime() > maxAge) {
          fs.unlinkSync(filePath);
          deletedCount++;
        }
      }

      if (deletedCount > 0) {
        logger.info('Cleaned up old PDF files', { deletedCount });
      }

      return deletedCount;
    } catch (error) {
      logger.error('Failed to cleanup old files', { error: error.message });
      return 0;
    }
  }

  /**
   * Get storage statistics
   */
  public getStorageStats(): {
    totalFiles: number;
    totalSize: number;
    averageSize: number;
  } {
    try {
      const files = fs.readdirSync(this.uploadDir);
      let totalSize = 0;

      for (const file of files) {
        const filePath = path.join(this.uploadDir, file);
        const stats = fs.statSync(filePath);
        totalSize += stats.size;
      }

      return {
        totalFiles: files.length,
        totalSize,
        averageSize: files.length > 0 ? totalSize / files.length : 0,
      };
    } catch (error) {
      logger.error('Failed to get storage stats', { error: error.message });
      return {
        totalFiles: 0,
        totalSize: 0,
        averageSize: 0,
      };
    }
  }
}

// Export singleton instance
export const pdfDownloadService = new PDFDownloadService(); 