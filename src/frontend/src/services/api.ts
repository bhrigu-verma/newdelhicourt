import axios, { AxiosResponse, AxiosError } from 'axios';
import { API_ENDPOINTS } from '../utils/constants';
import { 
  CaseSearchParams, 
  CaseSearchResponse, 
  QueryHistoryResponse,
  DatabaseStats,
  StorageStats,
  ApiError 
} from '../types/case';

// Create axios instance
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || '',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    // Add any request headers or modifications here
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response: AxiosResponse) => {
    return response;
  },
  (error: AxiosError) => {
    // Handle common errors
    if (error.response) {
      const { status, data } = error.response;
      
      switch (status) {
        case 429:
          throw new Error('Rate limit exceeded. Please try again later.');
        case 503:
          throw new Error('Service temporarily unavailable. Please try again later.');
        case 500:
          throw new Error('Internal server error. Please try again later.');
        default:
          if (data && typeof data === 'object' && 'message' in data) {
            throw new Error((data as any).message);
          }
          throw new Error(`Request failed with status ${status}`);
      }
    } else if (error.request) {
      throw new Error('Network error. Please check your connection.');
    } else {
      throw new Error('Request failed. Please try again.');
    }
  }
);

/**
 * API Service for case-related operations
 */
export class ApiService {
  /**
   * Search for case details
   */
  static async searchCase(params: CaseSearchParams): Promise<CaseSearchResponse> {
    try {
      const response = await api.post<CaseSearchResponse>(API_ENDPOINTS.CASES.SEARCH, params);
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get case by ID
   */
  static async getCaseById(caseId: number): Promise<CaseSearchResponse> {
    try {
      const response = await api.get<CaseSearchResponse>(`/api/cases/${caseId}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Download PDF
   */
  static async downloadPDF(caseId: number, orderId: number): Promise<Blob> {
    try {
      const response = await api.get(`/api/cases/${caseId}/orders/${orderId}/download`, {
        responseType: 'blob',
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get query history
   */
  static async getQueryHistory(page: number = 1, limit: number = 10): Promise<QueryHistoryResponse> {
    try {
      const response = await api.get<QueryHistoryResponse>(API_ENDPOINTS.CASES.HISTORY, {
        params: { page, limit },
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get database statistics
   */
  static async getDatabaseStats(): Promise<{ success: boolean; message: string; data: DatabaseStats }> {
    try {
      const response = await api.get<{ success: boolean; message: string; data: DatabaseStats }>(
        API_ENDPOINTS.CASES.STATS.DATABASE
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get storage statistics
   */
  static async getStorageStats(): Promise<{ success: boolean; message: string; data: StorageStats }> {
    try {
      const response = await api.get<{ success: boolean; message: string; data: StorageStats }>(
        API_ENDPOINTS.CASES.STATS.STORAGE
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Health check
   */
  static async healthCheck(): Promise<{ success: boolean; message: string; data: any }> {
    try {
      const response = await api.get<{ success: boolean; message: string; data: any }>(
        API_ENDPOINTS.HEALTH.CHECK
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Detailed health check
   */
  static async detailedHealthCheck(): Promise<{ success: boolean; message: string; data: any }> {
    try {
      const response = await api.get<{ success: boolean; message: string; data: any }>(
        API_ENDPOINTS.HEALTH.DETAILED
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * System information
   */
  static async systemInfo(): Promise<{ success: boolean; message: string; data: any }> {
    try {
      const response = await api.get<{ success: boolean; message: string; data: any }>(
        API_ENDPOINTS.HEALTH.SYSTEM
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  }
}

/**
 * Utility functions for API operations
 */
export const apiUtils = {
  /**
   * Format file size
   */
  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 B';
    
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  },

  /**
   * Format date
   */
  formatDate(date: Date | string, format: 'short' | 'long' | 'full' = 'short'): string {
    const d = new Date(date);
    
    if (isNaN(d.getTime())) {
      return 'Invalid date';
    }

    const options: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: format === 'short' ? 'short' : 'long',
      day: 'numeric',
    };

    if (format === 'full') {
      options.hour = '2-digit';
      options.minute = '2-digit';
    }

    return d.toLocaleDateString('en-US', options);
  },

  /**
   * Validate case number
   */
  validateCaseNumber(caseNumber: string): boolean {
    const { MIN_LENGTH, MAX_LENGTH, PATTERN } = require('../utils/constants').VALIDATION_RULES.CASE_NUMBER;
    return caseNumber.length >= MIN_LENGTH && 
           caseNumber.length <= MAX_LENGTH && 
           PATTERN.test(caseNumber);
  },

  /**
   * Validate case type
   */
  validateCaseType(caseType: string): boolean {
    const { MIN_LENGTH, MAX_LENGTH } = require('../utils/constants').VALIDATION_RULES.CASE_TYPE;
    return caseType.length >= MIN_LENGTH && caseType.length <= MAX_LENGTH;
  },

  /**
   * Validate filing year
   */
  validateFilingYear(year: number): boolean {
    const { MIN, MAX } = require('../utils/constants').VALIDATION_RULES.FILING_YEAR;
    return year >= MIN && year <= MAX;
  },

  /**
   * Get download URL for PDF
   */
  getPDFDownloadUrl(caseId: number, orderId: number): string {
    return `/api/cases/${caseId}/orders/${orderId}/download`;
  },
};

export default ApiService; 