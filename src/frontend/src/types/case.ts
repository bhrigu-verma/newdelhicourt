export interface CaseSearchParams {
  caseType: string;
  caseNumber: string;
  filingYear: number;
}

export interface Order {
  id: number;
  orderDate?: Date;
  orderType?: string;
  pdfUrl?: string;
  pdfFilename?: string;
  createdAt: Date;
}

export interface Case {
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
  orders: Order[];
}

export interface CaseSearchResponse {
  success: boolean;
  message: string;
  data?: Case;
  captchaRequired?: boolean;
}

export interface QueryHistoryItem {
  id: number;
  caseNumber?: string;
  caseType?: string;
  filingYear?: number;
  success: boolean;
  errorMessage?: string;
  createdAt: Date;
}

export interface QueryHistoryResponse {
  success: boolean;
  message: string;
  data: {
    data: QueryHistoryItem[];
    total: number;
    page: number;
    limit: number;
  };
}

export interface DatabaseStats {
  totalCases: number;
  totalOrders: number;
  totalQueries: number;
  successfulQueries: number;
  failedQueries: number;
}

export interface StorageStats {
  totalFiles: number;
  totalSize: number;
  averageSize: number;
}

export interface ApiError {
  success: false;
  message: string;
  statusCode?: number;
  details?: any;
} 