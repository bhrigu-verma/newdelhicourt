import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Search, FileText, History, BarChart3, Info } from 'lucide-react';
import CaseSearchForm from './components/CaseSearchForm';
import CaseDetails from './components/CaseDetails';
import LoadingSpinner from './components/LoadingSpinner';
import ErrorMessage from './components/ErrorMessage';
import { useCaseSearch } from './hooks/useCaseSearch';
import { APP_CONFIG } from './utils/constants';

const App: React.FC = () => {
  const { searchCase, caseData, isLoading, error, isSuccess, reset } = useCaseSearch();

  return (
    <Router>
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <header className="bg-white shadow-sm border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center py-4">
              <div className="flex items-center space-x-3">
                <div className="flex-shrink-0">
                  <FileText className="h-8 w-8 text-primary-600" />
                </div>
                <div>
                  <h1 className="text-xl font-semibold text-gray-900">
                    {APP_CONFIG.NAME}
                  </h1>
                  <p className="text-sm text-gray-500">
                    {APP_CONFIG.COURT_NAME}
                  </p>
                </div>
              </div>
              <nav className="flex space-x-4">
                <a
                  href="#search"
                  className="flex items-center space-x-1 text-gray-600 hover:text-primary-600 transition-colors"
                >
                  <Search className="h-4 w-4" />
                  <span>Search</span>
                </a>
                <a
                  href="#history"
                  className="flex items-center space-x-1 text-gray-600 hover:text-primary-600 transition-colors"
                >
                  <History className="h-4 w-4" />
                  <span>History</span>
                </a>
                <a
                  href="#stats"
                  className="flex items-center space-x-1 text-gray-600 hover:text-primary-600 transition-colors"
                >
                  <BarChart3 className="h-4 w-4" />
                  <span>Stats</span>
                </a>
                <a
                  href="#about"
                  className="flex items-center space-x-1 text-gray-600 hover:text-primary-600 transition-colors"
                >
                  <Info className="h-4 w-4" />
                  <span>About</span>
                </a>
              </nav>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Routes>
            <Route
              path="/"
              element={
                <div className="space-y-8">
                  {/* Search Section */}
                  <section id="search" className="card animate-fade-in">
                    <div className="card-header">
                      <h2 className="text-lg font-semibold text-gray-900">
                        Search Case Details
                      </h2>
                      <p className="text-sm text-gray-600 mt-1">
                        Enter case details to search for information from {APP_CONFIG.COURT_NAME}
                      </p>
                    </div>
                    <div className="card-body">
                      <CaseSearchForm onSearch={searchCase} />
                    </div>
                  </section>

                  {/* Loading State */}
                  {isLoading && (
                    <section className="card animate-fade-in">
                      <div className="card-body">
                        <LoadingSpinner />
                      </div>
                    </section>
                  )}

                  {/* Error State */}
                  {error && (
                    <section className="card animate-fade-in">
                      <div className="card-body">
                        <ErrorMessage message={error} onRetry={reset} />
                      </div>
                    </section>
                  )}

                  {/* Results Section */}
                  {isSuccess && caseData && (
                    <section className="card animate-fade-in">
                      <div className="card-header">
                        <h2 className="text-lg font-semibold text-gray-900">
                          Case Details
                        </h2>
                        <p className="text-sm text-gray-600 mt-1">
                          Found case information
                        </p>
                      </div>
                      <div className="card-body">
                        <CaseDetails caseData={caseData} />
                      </div>
                    </section>
                  )}

                  {/* History Section */}
                  <section id="history" className="card animate-fade-in">
                    <div className="card-header">
                      <h2 className="text-lg font-semibold text-gray-900">
                        Search History
                      </h2>
                      <p className="text-sm text-gray-600 mt-1">
                        Recent case searches
                      </p>
                    </div>
                    <div className="card-body">
                      <div className="text-center py-8 text-gray-500">
                        <History className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                        <p>Search history will appear here</p>
                      </div>
                    </div>
                  </section>

                  {/* Stats Section */}
                  <section id="stats" className="card animate-fade-in">
                    <div className="card-header">
                      <h2 className="text-lg font-semibold text-gray-900">
                        System Statistics
                      </h2>
                      <p className="text-sm text-gray-600 mt-1">
                        Database and storage information
                      </p>
                    </div>
                    <div className="card-body">
                      <div className="text-center py-8 text-gray-500">
                        <BarChart3 className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                        <p>System statistics will appear here</p>
                      </div>
                    </div>
                  </section>

                  {/* About Section */}
                  <section id="about" className="card animate-fade-in">
                    <div className="card-header">
                      <h2 className="text-lg font-semibold text-gray-900">
                        About
                      </h2>
                      <p className="text-sm text-gray-600 mt-1">
                        Application information
                      </p>
                    </div>
                    <div className="card-body">
                      <div className="prose prose-sm max-w-none">
                        <h3 className="text-lg font-medium text-gray-900 mb-4">
                          {APP_CONFIG.NAME}
                        </h3>
                        <p className="text-gray-600 mb-4">
                          {APP_CONFIG.DESCRIPTION}
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                          <div>
                            <strong className="text-gray-900">Version:</strong>
                            <span className="ml-2 text-gray-600">{APP_CONFIG.VERSION}</span>
                          </div>
                          <div>
                            <strong className="text-gray-900">Target Court:</strong>
                            <span className="ml-2 text-gray-600">{APP_CONFIG.COURT_NAME}</span>
                          </div>
                          <div>
                            <strong className="text-gray-900">Court Website:</strong>
                            <a
                              href={APP_CONFIG.COURT_URL}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="ml-2 text-primary-600 hover:text-primary-700"
                            >
                              {APP_CONFIG.COURT_URL}
                            </a>
                          </div>
                        </div>
                      </div>
                    </div>
                  </section>
                </div>
              }
            />
          </Routes>
        </main>

        {/* Footer */}
        <footer className="bg-white border-t border-gray-200 mt-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="text-center text-sm text-gray-500">
              <p>
                © {new Date().getFullYear()} {APP_CONFIG.NAME}. All rights reserved.
              </p>
              <p className="mt-1">
                Designed for educational and legitimate research purposes.
              </p>
            </div>
          </div>
        </footer>
      </div>
    </Router>
  );
};

export default App; 