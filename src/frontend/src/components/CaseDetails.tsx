import React from 'react';
import { Calendar, User, FileText, Download, ExternalLink, Clock, Tag } from 'lucide-react';
import { Case, Order } from '../types/case';
import { usePDFDownload } from '../hooks/useCaseSearch';
import { apiUtils } from '../services/api';

interface CaseDetailsProps {
  caseData: Case;
}

const CaseDetails: React.FC<CaseDetailsProps> = ({ caseData }) => {
  const { downloadPDF, isDownloading } = usePDFDownload();

  const handleDownloadPDF = async (order: Order) => {
    if (!order.pdfUrl) {
      alert('PDF not available for this order');
      return;
    }

    try {
      await downloadPDF(caseData.id, order.id, order.pdfFilename);
    } catch (error) {
      console.error('Download failed:', error);
    }
  };

  const formatDate = (date: Date | string | undefined): string => {
    if (!date) return 'Not available';
    return apiUtils.formatDate(date, 'long');
  };

  const getStatusBadge = (status: string | undefined) => {
    if (!status) return null;

    const statusLower = status.toLowerCase();
    let badgeClass = 'badge-info';

    if (statusLower.includes('pending') || statusLower.includes('ongoing')) {
      badgeClass = 'badge-warning';
    } else if (statusLower.includes('disposed') || statusLower.includes('closed')) {
      badgeClass = 'badge-success';
    } else if (statusLower.includes('dismissed') || statusLower.includes('rejected')) {
      badgeClass = 'badge-error';
    }

    return (
      <span className={`badge ${badgeClass}`}>
        {status}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Case Header */}
      <div className="bg-gradient-to-r from-primary-50 to-primary-100 rounded-lg p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-2xl font-bold text-gray-900">
              {caseData.caseType} No. {caseData.caseNumber} of {caseData.filingYear}
            </h3>
            <p className="text-gray-600 mt-1">
              Case ID: {caseData.id}
            </p>
          </div>
          <div className="text-right">
            {getStatusBadge(caseData.caseStatus)}
          </div>
        </div>
      </div>

      {/* Case Information Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Basic Information */}
        <div className="card">
          <div className="card-header">
            <h4 className="text-lg font-semibold text-gray-900 flex items-center">
              <FileText className="h-5 w-5 mr-2" />
              Case Information
            </h4>
          </div>
          <div className="card-body space-y-4">
            <div className="flex items-center">
              <Tag className="h-4 w-4 text-gray-400 mr-3" />
              <div>
                <p className="text-sm font-medium text-gray-900">Case Type</p>
                <p className="text-sm text-gray-600">{caseData.caseType}</p>
              </div>
            </div>

            <div className="flex items-center">
              <Calendar className="h-4 w-4 text-gray-400 mr-3" />
              <div>
                <p className="text-sm font-medium text-gray-900">Filing Date</p>
                <p className="text-sm text-gray-600">{formatDate(caseData.filingDate)}</p>
              </div>
            </div>

            {caseData.nextHearingDate && (
              <div className="flex items-center">
                <Clock className="h-4 w-4 text-gray-400 mr-3" />
                <div>
                  <p className="text-sm font-medium text-gray-900">Next Hearing</p>
                  <p className="text-sm text-gray-600">{formatDate(caseData.nextHearingDate)}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Parties Information */}
        <div className="card">
          <div className="card-header">
            <h4 className="text-lg font-semibold text-gray-900 flex items-center">
              <User className="h-5 w-5 mr-2" />
              Parties
            </h4>
          </div>
          <div className="card-body space-y-4">
            {caseData.petitionerName && (
              <div>
                <p className="text-sm font-medium text-gray-900">Petitioner</p>
                <p className="text-sm text-gray-600">{caseData.petitionerName}</p>
              </div>
            )}

            {caseData.respondentName && (
              <div>
                <p className="text-sm font-medium text-gray-900">Respondent</p>
                <p className="text-sm text-gray-600">{caseData.respondentName}</p>
              </div>
            )}

            {!caseData.petitionerName && !caseData.respondentName && (
              <p className="text-sm text-gray-500">Party information not available</p>
            )}
          </div>
        </div>
      </div>

      {/* Orders/Judgments */}
      {caseData.orders.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h4 className="text-lg font-semibold text-gray-900 flex items-center">
              <FileText className="h-5 w-5 mr-2" />
              Orders & Judgments ({caseData.orders.length})
            </h4>
          </div>
          <div className="card-body">
            <div className="space-y-4">
              {caseData.orders.map((order, index) => (
                <div
                  key={order.id}
                  className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-2">
                        <span className="text-sm font-medium text-gray-900">
                          Order #{index + 1}
                        </span>
                        {order.orderType && (
                          <span className="badge badge-info text-xs">
                            {order.orderType}
                          </span>
                        )}
                      </div>

                      {order.orderDate && (
                        <div className="flex items-center text-sm text-gray-600 mb-2">
                          <Calendar className="h-4 w-4 mr-1" />
                          {formatDate(order.orderDate)}
                        </div>
                      )}

                      <div className="text-xs text-gray-500">
                        Order ID: {order.id}
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      {order.pdfUrl && (
                        <button
                          onClick={() => handleDownloadPDF(order)}
                          disabled={isDownloading}
                          className="btn btn-primary text-xs px-3 py-1 disabled:opacity-50"
                        >
                          {isDownloading ? (
                            <div className="flex items-center">
                              <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white mr-1"></div>
                              Downloading...
                            </div>
                          ) : (
                            <div className="flex items-center">
                              <Download className="h-3 w-3 mr-1" />
                              Download
                            </div>
                          )}
                        </button>
                      )}

                      {order.pdfUrl && order.pdfUrl.startsWith('http') && (
                        <a
                          href={order.pdfUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-secondary text-xs px-3 py-1"
                        >
                          <ExternalLink className="h-3 w-3 mr-1" />
                          View
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* No Orders Message */}
      {caseData.orders.length === 0 && (
        <div className="card">
          <div className="card-body text-center py-8">
            <FileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p className="text-gray-500">No orders or judgments found for this case.</p>
          </div>
        </div>
      )}

      {/* Case Metadata */}
      <div className="text-xs text-gray-500 text-center">
        <p>
          Last updated: {formatDate(caseData.updatedAt, 'full')} | 
          Created: {formatDate(caseData.createdAt, 'full')}
        </p>
      </div>
    </div>
  );
};

export default CaseDetails; 