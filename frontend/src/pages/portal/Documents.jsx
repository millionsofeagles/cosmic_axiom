import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import DocumentViewer from '../../components/DocumentViewer';
import {
  DocumentTextIcon,
  ArrowDownTrayIcon,
  ShieldCheckIcon,
  FolderIcon,
  EyeIcon
} from '@heroicons/react/24/outline';

const formatDate = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'short', 
    day: 'numeric' 
  });
};

const Documents = () => {
  const [engagements, setEngagements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerDocument, setViewerDocument] = useState({ type: '', id: '', title: '' });

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${import.meta.env.VITE_SATELLITE_URL}/portal/engagements`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch documents');
      }

      const data = await response.json();
      // Filter engagements that have documents
      const engagementsWithDocs = data.filter(eng => 
        (eng.reports && eng.reports.length > 0) || (eng.roes && eng.roes.length > 0)
      );
      setEngagements(engagementsWithDocs);
      setError(null);
    } catch (err) {
      setError('Failed to load documents');
      console.error('Error fetching documents:', err);
    } finally {
      setLoading(false);
    }
  };

  const viewDocument = (type, docId, title) => {
    setViewerDocument({ type, id: docId, title });
    setViewerOpen(true);
  };

  const downloadDocument = async (type, docId, title) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${import.meta.env.VITE_SATELLITE_URL}/portal/documents/${type}/${docId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to download document');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `${title}-${type}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error('Error downloading document:', err);
      alert('Failed to download document');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
        {error}
      </div>
    );
  }

  const allReports = engagements.flatMap(eng => 
    (eng.reports || []).map(report => ({ ...report, engagement: eng }))
  );
  
  const allRoes = engagements.flatMap(eng => 
    (eng.roes || []).map(roe => ({ ...roe, engagement: eng }))
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Documents</h1>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
          Access and download your security assessment documents
        </p>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <div className="bg-white dark:bg-gray-800 overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <FolderIcon className="h-6 w-6 text-gray-400 dark:text-gray-500" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">
                    Engagements with Documents
                  </dt>
                  <dd className="text-lg font-medium text-gray-900 dark:text-white">
                    {engagements.length}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <DocumentTextIcon className="h-6 w-6 text-blue-600" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">
                    Total Reports
                  </dt>
                  <dd className="text-lg font-medium text-gray-900 dark:text-white">
                    {allReports.length}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <ShieldCheckIcon className="h-6 w-6 text-purple-600" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">
                    Rules of Engagement
                  </dt>
                  <dd className="text-lg font-medium text-gray-900 dark:text-white">
                    {allRoes.length}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Documents by Engagement */}
      <div className="space-y-6">
        {engagements.map((engagement) => (
          <div key={engagement.id} className="bg-white dark:bg-gray-800 shadow rounded-lg">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                <Link 
                  to={`/portal/engagements/${engagement.id}`}
                  className="hover:text-indigo-600 dark:hover:text-indigo-400"
                >
                  {engagement.name}
                </Link>
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {engagement.type?.replace(/_/g, ' ')} • {formatDate(engagement.startDate)}
              </p>
            </div>
            
            <div className="p-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Reports */}
                {engagement.reports && engagement.reports.length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-3">
                      Reports ({engagement.reports.length})
                    </h4>
                    <ul className="space-y-2">
                      {engagement.reports.map((report) => (
                        <li key={report.id} className="flex items-center justify-between p-3 border border-gray-200 dark:border-gray-700 rounded">
                          <div className="flex items-center min-w-0 flex-1">
                            <DocumentTextIcon className="h-5 w-5 text-blue-600 mr-3 flex-shrink-0" />
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                                {report.title}
                              </p>
                              <p className="text-xs text-gray-500 dark:text-gray-400">
                                {formatDate(report.createdAt)}
                              </p>
                            </div>
                          </div>
                          <div className="ml-3 flex space-x-2 flex-shrink-0">
                            <button
                              onClick={() => viewDocument('report', report.id, report.title)}
                              className="inline-flex items-center px-3 py-1 border border-transparent text-xs font-medium rounded-md text-blue-600 bg-blue-100 hover:bg-blue-200"
                            >
                              <EyeIcon className="h-4 w-4 mr-1" />
                              View
                            </button>
                            <button
                              onClick={() => downloadDocument('report', report.id, report.title)}
                              className="inline-flex items-center px-3 py-1 border border-transparent text-xs font-medium rounded-md text-indigo-600 bg-indigo-100 hover:bg-indigo-200"
                            >
                              <ArrowDownTrayIcon className="h-4 w-4 mr-1" />
                              Download
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* RoEs */}
                {engagement.roes && engagement.roes.length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-3">
                      Rules of Engagement ({engagement.roes.length})
                    </h4>
                    <ul className="space-y-2">
                      {engagement.roes.map((roe) => (
                        <li key={roe.id} className="flex items-center justify-between p-3 border border-gray-200 dark:border-gray-700 rounded">
                          <div className="flex items-center min-w-0 flex-1">
                            <ShieldCheckIcon className="h-5 w-5 text-purple-600 mr-3 flex-shrink-0" />
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                                {roe.title}
                              </p>
                              <div className="flex items-center space-x-2 text-xs text-gray-500 dark:text-gray-400">
                                <span>Version {roe.version}</span>
                                {roe.approvedAt && (
                                  <span className="text-green-600">• Approved</span>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="ml-3 flex space-x-2 flex-shrink-0">
                            <button
                              onClick={() => viewDocument('roe', roe.id, roe.title)}
                              className="inline-flex items-center px-3 py-1 border border-transparent text-xs font-medium rounded-md text-blue-600 bg-blue-100 hover:bg-blue-200"
                            >
                              <EyeIcon className="h-4 w-4 mr-1" />
                              View
                            </button>
                            <button
                              onClick={() => downloadDocument('roe', roe.id, roe.title)}
                              className="inline-flex items-center px-3 py-1 border border-transparent text-xs font-medium rounded-md text-indigo-600 bg-indigo-100 hover:bg-indigo-200"
                            >
                              <ArrowDownTrayIcon className="h-4 w-4 mr-1" />
                              Download
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {engagements.length === 0 && (
        <div className="text-center">
          <FolderIcon className="mx-auto h-12 w-12 text-gray-400 dark:text-gray-500" />
          <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No documents available</h3>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Documents will appear here once your engagements have generated reports or RoEs.
          </p>
        </div>
      )}

      <DocumentViewer
        isOpen={viewerOpen}
        onClose={() => setViewerOpen(false)}
        documentType={viewerDocument.type}
        documentId={viewerDocument.id}
        title={viewerDocument.title}
      />
    </div>
  );
};

export default Documents;