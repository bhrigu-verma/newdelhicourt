import React, { useState } from 'react';
import { Search, AlertCircle } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { CaseSearchParams } from '../types/case';
import { CASE_TYPES, FILING_YEARS, VALIDATION_RULES } from '../utils/constants';
import { apiUtils } from '../services/api';

interface CaseSearchFormProps {
  onSearch: (params: CaseSearchParams) => void;
}

interface FormData {
  caseType: string;
  caseNumber: string;
  filingYear: number;
}

const CaseSearchForm: React.FC<CaseSearchFormProps> = ({ onSearch }) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
    reset,
    watch,
  } = useForm<FormData>({
    mode: 'onChange',
    defaultValues: {
      caseType: '',
      caseNumber: '',
      filingYear: new Date().getFullYear(),
    },
  });

  const watchedCaseNumber = watch('caseNumber');
  const watchedCaseType = watch('caseType');
  const watchedFilingYear = watch('filingYear');

  const onSubmit = async (data: FormData) => {
    if (isSubmitting) return;

    setIsSubmitting(true);
    try {
      // Validate case number
      if (!apiUtils.validateCaseNumber(data.caseNumber)) {
        throw new Error('Invalid case number format');
      }

      // Validate case type
      if (!apiUtils.validateCaseType(data.caseType)) {
        throw new Error('Invalid case type');
      }

      // Validate filing year
      if (!apiUtils.validateFilingYear(data.filingYear)) {
        throw new Error('Invalid filing year');
      }

      onSearch({
        caseType: data.caseType.trim(),
        caseNumber: data.caseNumber.trim(),
        filingYear: data.filingYear,
      });
    } catch (error) {
      console.error('Form submission error:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    reset();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Case Type */}
      <div>
        <label htmlFor="caseType" className="block text-sm font-medium text-gray-700 mb-2">
          Case Type *
        </label>
        <select
          id="caseType"
          {...register('caseType', {
            required: 'Case type is required',
            validate: (value) => {
              if (!value.trim()) return 'Case type is required';
              if (!apiUtils.validateCaseType(value)) return 'Invalid case type';
              return true;
            },
          })}
          className={`input ${errors.caseType ? 'input-error' : ''}`}
        >
          <option value="">Select case type</option>
          {CASE_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
        {errors.caseType && (
          <p className="mt-1 text-sm text-error-600 flex items-center">
            <AlertCircle className="h-4 w-4 mr-1" />
            {errors.caseType.message}
          </p>
        )}
      </div>

      {/* Case Number */}
      <div>
        <label htmlFor="caseNumber" className="block text-sm font-medium text-gray-700 mb-2">
          Case Number *
        </label>
        <input
          type="text"
          id="caseNumber"
          placeholder="e.g., 12345/2023"
          {...register('caseNumber', {
            required: 'Case number is required',
            minLength: {
              value: VALIDATION_RULES.CASE_NUMBER.MIN_LENGTH,
              message: `Case number must be at least ${VALIDATION_RULES.CASE_NUMBER.MIN_LENGTH} characters`,
            },
            maxLength: {
              value: VALIDATION_RULES.CASE_NUMBER.MAX_LENGTH,
              message: `Case number must be no more than ${VALIDATION_RULES.CASE_NUMBER.MAX_LENGTH} characters`,
            },
            pattern: {
              value: VALIDATION_RULES.CASE_NUMBER.PATTERN,
              message: 'Case number contains invalid characters',
            },
            validate: (value) => {
              if (!value.trim()) return 'Case number is required';
              if (!apiUtils.validateCaseNumber(value)) return 'Invalid case number format';
              return true;
            },
          })}
          className={`input ${errors.caseNumber ? 'input-error' : ''}`}
        />
        {errors.caseNumber && (
          <p className="mt-1 text-sm text-error-600 flex items-center">
            <AlertCircle className="h-4 w-4 mr-1" />
            {errors.caseNumber.message}
          </p>
        )}
        {watchedCaseNumber && !errors.caseNumber && (
          <p className="mt-1 text-sm text-success-600">
            ✓ Valid case number format
          </p>
        )}
      </div>

      {/* Filing Year */}
      <div>
        <label htmlFor="filingYear" className="block text-sm font-medium text-gray-700 mb-2">
          Filing Year *
        </label>
        <select
          id="filingYear"
          {...register('filingYear', {
            required: 'Filing year is required',
            valueAsNumber: true,
            validate: (value) => {
              if (!value) return 'Filing year is required';
              if (!apiUtils.validateFilingYear(value)) return 'Invalid filing year';
              return true;
            },
          })}
          className={`input ${errors.filingYear ? 'input-error' : ''}`}
        >
          <option value="">Select filing year</option>
          {FILING_YEARS.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </select>
        {errors.filingYear && (
          <p className="mt-1 text-sm text-error-600 flex items-center">
            <AlertCircle className="h-4 w-4 mr-1" />
            {errors.filingYear.message}
          </p>
        )}
      </div>

      {/* Form Actions */}
      <div className="flex flex-col sm:flex-row gap-3 pt-4">
        <button
          type="submit"
          disabled={!isValid || isSubmitting}
          className="btn-primary flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? (
            <div className="flex items-center">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              Searching...
            </div>
          ) : (
            <div className="flex items-center">
              <Search className="h-4 w-4 mr-2" />
              Search Case
            </div>
          )}
        </button>
        
        <button
          type="button"
          onClick={handleReset}
          disabled={isSubmitting}
          className="btn-secondary flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Reset Form
        </button>
      </div>

      {/* Form Status */}
      <div className="text-sm text-gray-600">
        <p>
          <strong>Note:</strong> This application searches for case information from the{' '}
          <a
            href="https://delhihighcourt.nic.in"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary-600 hover:text-primary-700 underline"
          >
            Delhi High Court website
          </a>
          .
        </p>
        <p className="mt-1">
          Please ensure you have the correct case details before searching.
        </p>
      </div>
    </form>
  );
};

export default CaseSearchForm; 