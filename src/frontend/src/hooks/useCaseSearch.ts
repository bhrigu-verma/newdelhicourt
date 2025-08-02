import { useState, useCallback } from 'react';
import { useMutation, useQuery } from 'react-query';
import toast from 'react-hot-toast';
import ApiService from '../services/api';
import { CaseSearchParams, CaseSearchResponse, Case } from '../types/case';
import { ERROR_MESSAGES, SUCCESS_MESSAGES } from '../utils/constants';

interface UseCaseSearchReturn {
  searchCase: (params: CaseSearchParams) => void;
  caseData: Case | null;
  isLoading: boolean;
  error: string | null;
  isSuccess: boolean;
  reset: () => void;
}

/**
 * Custom hook for case search functionality
 */
export const useCaseSearch = (): UseCaseSearchReturn => {
  const [caseData, setCaseData] = useState<Case | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const mutation = useMutation<CaseSearchResponse, Error, CaseSearchParams>(
    (params: CaseSearchParams) => ApiService.searchCase(params),
    {
      onSuccess: (response) => {
        if (response.success && response.data) {
          setCaseData(response.data);
          setError(null);
          setIsSuccess(true);
          toast.success(SUCCESS_MESSAGES.CASE_FOUND);
        } else {
          setError(response.message || ERROR_MESSAGES.CASE_NOT_FOUND);
          setCaseData(null);
          setIsSuccess(false);
          toast.error(response.message || ERROR_MESSAGES.CASE_NOT_FOUND);
        }
      },
      onError: (error: Error) => {
        setError(error.message);
        setCaseData(null);
        setIsSuccess(false);
        toast.error(error.message);
      },
    }
  );

  const searchCase = useCallback((params: CaseSearchParams) => {
    // Reset state
    setError(null);
    setIsSuccess(false);
    
    // Validate parameters
    if (!params.caseType?.trim()) {
      const errorMsg = 'Case type is required';
      setError(errorMsg);
      toast.error(errorMsg);
      return;
    }

    if (!params.caseNumber?.trim()) {
      const errorMsg = 'Case number is required';
      setError(errorMsg);
      toast.error(errorMsg);
      return;
    }

    if (!params.filingYear) {
      const errorMsg = 'Filing year is required';
      setError(errorMsg);
      toast.error(errorMsg);
      return;
    }

    // Execute search
    mutation.mutate(params);
  }, [mutation]);

  const reset = useCallback(() => {
    setCaseData(null);
    setError(null);
    setIsSuccess(false);
    mutation.reset();
  }, [mutation]);

  return {
    searchCase,
    caseData,
    isLoading: mutation.isLoading,
    error,
    isSuccess,
    reset,
  };
};

/**
 * Custom hook for downloading PDF
 */
export const usePDFDownload = () => {
  const [isDownloading, setIsDownloading] = useState(false);

  const downloadPDF = useCallback(async (caseId: number, orderId: number, filename?: string) => {
    try {
      setIsDownloading(true);
      
      const blob = await ApiService.downloadPDF(caseId, orderId);
      
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename || `case-${caseId}-order-${orderId}.pdf`;
      
      // Trigger download
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // Cleanup
      window.URL.revokeObjectURL(url);
      
      toast.success('PDF downloaded successfully');
    } catch (error) {
      toast.error('Failed to download PDF');
      console.error('PDF download error:', error);
    } finally {
      setIsDownloading(false);
    }
  }, []);

  return {
    downloadPDF,
    isDownloading,
  };
};

/**
 * Custom hook for query history
 */
export const useQueryHistory = (page: number = 1, limit: number = 10) => {
  const { data, isLoading, error, refetch } = useQuery(
    ['queryHistory', page, limit],
    () => ApiService.getQueryHistory(page, limit),
    {
      keepPreviousData: true,
      staleTime: 5 * 60 * 1000, // 5 minutes
    }
  );

  return {
    history: data?.data,
    isLoading,
    error,
    refetch,
  };
};

/**
 * Custom hook for system statistics
 */
export const useSystemStats = () => {
  const { data: dbStats, isLoading: dbLoading, error: dbError } = useQuery(
    ['databaseStats'],
    () => ApiService.getDatabaseStats(),
    {
      staleTime: 10 * 60 * 1000, // 10 minutes
    }
  );

  const { data: storageStats, isLoading: storageLoading, error: storageError } = useQuery(
    ['storageStats'],
    () => ApiService.getStorageStats(),
    {
      staleTime: 10 * 60 * 1000, // 10 minutes
    }
  );

  return {
    databaseStats: dbStats?.data,
    storageStats: storageStats?.data,
    isLoading: dbLoading || storageLoading,
    error: dbError || storageError,
  };
}; 