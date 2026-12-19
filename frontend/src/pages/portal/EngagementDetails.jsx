import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import DocumentViewer from '../../components/DocumentViewer';
import ScopeFileUpload from '../../components/ScopeFileUpload';
import {
  CalendarIcon,
  DocumentTextIcon,
  CheckCircleIcon,
  ClockIcon,
  ExclamationCircleIcon,
  ArrowDownTrayIcon,
  ShieldCheckIcon,
  EyeIcon,
  PlusIcon,
  PencilIcon,
  TrashIcon,
  ServerIcon,
  GlobeAltIcon,
  DevicePhoneMobileIcon,
  CloudIcon,
  DocumentArrowUpIcon
} from '@heroicons/react/24/outline';

const formatDate = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'short', 
    day: 'numeric' 
  });
};

const statusColors = {
  PLANNED: 'bg-blue-100 text-blue-800',
  ACTIVE: 'bg-green-100 text-green-800',
  COMPLETED: 'bg-gray-100 text-gray-800',
  DRAFT: 'bg-yellow-100 text-yellow-800',
  APPROVED: 'bg-purple-100 text-purple-800',
};

const assetTypeIcons = {
  NETWORK: ServerIcon,
  WEB_APPLICATION: GlobeAltIcon,
  MOBILE_APP: DevicePhoneMobileIcon,
  CLOUD_RESOURCE: CloudIcon,
  API: ServerIcon,
  INFRASTRUCTURE: ServerIcon
};

const EngagementDetails = () => {
  const { id } = useParams();
  const [engagement, setEngagement] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerData, setViewerData] = useState(null);
  const [showScopeModal, setShowScopeModal] = useState(false);
  const [editingScope, setEditingScope] = useState(null);
  const [showFileUpload, setShowFileUpload] = useState(false);
  const [scopeFormData, setScopeFormData] = useState({
    address: '',
    description: '',
    inScope: true,
    notes: '',
    environment: 'PRODUCTION',
    criticality: 'MEDIUM',
    assetType: 'NETWORK'
  });

  useEffect(() => {
    fetchEngagement();
  }, [id]);

  const fetchEngagement = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${import.meta.env.VITE_SATELLITE_URL}/portal/engagements/${id}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch engagement details');
      }

      const data = await response.json();
      setEngagement(data);
      setError(null);
    } catch (err) {
      setError('Failed to load engagement details');
      console.error('Error fetching engagement:', err);
    } finally {
      setLoading(false);
    }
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

  const viewDocument = (type, docId, title) => {
    setViewerData({ type, docId, title });
    setViewerOpen(true);
  };

  const handleScopeSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const token = localStorage.getItem('token');
      const payload = {
        ...scopeFormData,
        engagementId: id
      };

      const url = editingScope 
        ? `${import.meta.env.VITE_SATELLITE_URL}/scope/${editingScope.id}`
        : `${import.meta.env.VITE_SATELLITE_URL}/scope`;
      
      const method = editingScope ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) throw new Error('Failed to save scope');

      await fetchEngagement(); // Refresh engagement data
      setShowScopeModal(false);
      resetScopeForm();
    } catch (err) {
      setError('Failed to save scope');
      console.error('Error saving scope:', err);
    }
  };

  const handleDeleteScope = async (scopeId) => {
    if (!confirm('Are you sure you want to delete this scope entry?')) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${import.meta.env.VITE_SATELLITE_URL}/scope/${scopeId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) throw new Error('Failed to delete scope');

      await fetchEngagement(); // Refresh engagement data
    } catch (err) {
      setError('Failed to delete scope');
      console.error('Error deleting scope:', err);
    }
  };

  const resetScopeForm = () => {
    setScopeFormData({
      address: '',
      description: '',
      inScope: true,
      notes: '',
      environment: 'PRODUCTION',
      criticality: 'MEDIUM',
      assetType: 'NETWORK'
    });
    setEditingScope(null);
  };

  const openEditScopeModal = (scope) => {
    setEditingScope(scope);
    setScopeFormData({
      address: scope.address || '',
      description: scope.description || '',
      inScope: scope.inScope ?? true,
      notes: scope.notes || '',
      environment: scope.environment || 'PRODUCTION',
      criticality: scope.criticality || 'MEDIUM',
      assetType: scope.assetType || 'NETWORK'
    });
    setShowScopeModal(true);
  };

  const handleBulkImport = async (scopes) => {
    try {
      const token = localStorage.getItem('token');
      
      // Import scopes one by one (could be optimized with a bulk endpoint)
      for (const scope of scopes) {
        const payload = {
          ...scope,
          engagementId: id
        };

        const response = await fetch(`${import.meta.env.VITE_SATELLITE_URL}/scope`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(payload)
        });

        if (!response.ok) {
          console.warn(`Failed to import scope: ${scope.address}`);
        }
      }

      // Refresh the engagement data
      await fetchEngagement();
      setShowFileUpload(false);
    } catch (err) {
      setError('Failed to import scopes from file');
      console.error('Bulk import error:', err);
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

  if (!engagement) {
    return (
      <div className="text-center">
        <h2 className="text-lg font-medium text-gray-900 dark:text-white">Engagement not found</h2>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Link to="/portal/dashboard" className="text-indigo-600 hover:text-indigo-500 text-sm font-medium">
          ← Back to Dashboard
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">{engagement.name}</h1>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
          {engagement.description}
        </p>
        
        {/* Engagement Progress */}
        <div className="mt-4 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Engagement Progress</span>
            <span className="text-sm text-gray-500 dark:text-gray-400">
              {engagement.status === 'PLANNED' && 'Not Started'}
              {engagement.status === 'ACTIVE' && 'In Progress'}
              {engagement.status === 'COMPLETED' && 'Completed'}
              {engagement.status === 'CANCELED' && 'Canceled'}
            </span>
          </div>
          
          {/* Progress Bar */}
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
            <div 
              className={`h-2 rounded-full transition-all duration-500 ${
                engagement.status === 'PLANNED' ? 'bg-yellow-500 w-[10%]' :
                engagement.status === 'ACTIVE' ? 'bg-blue-500 w-[60%]' :
                engagement.status === 'COMPLETED' ? 'bg-green-500 w-full' :
                'bg-red-500 w-[25%]'
              }`}
            ></div>
          </div>
          
          {/* Progress Steps */}
          <div className="flex justify-between mt-3 text-xs">
            <div className="flex flex-col items-center">
              <div className={`w-3 h-3 rounded-full ${
                ['PLANNED', 'ACTIVE', 'COMPLETED'].includes(engagement.status) 
                  ? 'bg-blue-500' : 'bg-gray-300 dark:bg-gray-600'
              }`}></div>
              <span className="mt-1 text-gray-600 dark:text-gray-400">Planning</span>
            </div>
            <div className="flex flex-col items-center">
              <div className={`w-3 h-3 rounded-full ${
                ['ACTIVE', 'COMPLETED'].includes(engagement.status) 
                  ? 'bg-blue-500' : 'bg-gray-300 dark:bg-gray-600'
              }`}></div>
              <span className="mt-1 text-gray-600 dark:text-gray-400">Testing</span>
            </div>
            <div className="flex flex-col items-center">
              <div className={`w-3 h-3 rounded-full ${
                engagement.status === 'COMPLETED' 
                  ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'
              }`}></div>
              <span className="mt-1 text-gray-600 dark:text-gray-400">Complete</span>
            </div>
          </div>
          
          {/* Timeline Information */}
          {(engagement.startDate || engagement.endDate) && (
            <div className="flex justify-between mt-3 text-xs text-gray-500 dark:text-gray-400">
              {engagement.startDate && (
                <span>Started: {formatDate(engagement.startDate)}</span>
              )}
              {engagement.endDate && (
                <span>
                  {engagement.status === 'COMPLETED' ? 'Completed' : 'Target End'}: {formatDate(engagement.endDate)}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Status and Details */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Status</dt>
            <dd className="mt-1">
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusColors[engagement.status]}`}>
                {engagement.status}
              </span>
            </dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Type</dt>
            <dd className="mt-1 text-sm text-gray-900 dark:text-white">
              {engagement.type?.replace(/_/g, ' ') || 'N/A'}
            </dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Start Date</dt>
            <dd className="mt-1 text-sm text-gray-900 dark:text-white">
              {engagement.startDate ? formatDate(engagement.startDate) : 'N/A'}
            </dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">End Date</dt>
            <dd className="mt-1 text-sm text-gray-900 dark:text-white">
              {engagement.endDate ? formatDate(engagement.endDate) : 'N/A'}
            </dd>
          </div>
        </div>
      </div>

      {/* Documents */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Rules of Engagement */}
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Rules of Engagement</h3>
          {engagement.roes && engagement.roes.length > 0 ? (
            <ul className="space-y-3">
              {engagement.roes.map((roe) => (
                <li key={roe.id} className="flex items-center justify-between p-3 border border-gray-200 dark:border-gray-700 rounded">
                  <div className="flex items-center">
                    <ShieldCheckIcon className="h-5 w-5 text-gray-400 dark:text-gray-500 mr-3" />
                    <div>
                      <p className="text-sm font-medium text-gray-900 dark:text-white">{roe.title}</p>
                      <div className="flex items-center space-x-2 text-xs text-gray-500 dark:text-gray-400">
                        <span>Version {roe.version}</span>
                        {roe.approvedAt && (
                          <span className="text-green-600">• Approved {formatDate(roe.approvedAt)}</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => viewDocument('roe', roe.id, roe.title)}
                      className="p-1 text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 rounded"
                      title="View document"
                    >
                      <EyeIcon className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => downloadDocument('roe', roe.id, roe.title)}
                      className="p-1 text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 rounded"
                      title="Download document"
                    >
                      <ArrowDownTrayIcon className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-gray-500 dark:text-gray-400">No RoEs available</p>
          )}
        </div>

        {/* Reports */}
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Reports</h3>
          {engagement.reports && engagement.reports.length > 0 ? (
            <ul className="space-y-3">
              {engagement.reports.map((report) => (
                <li key={report.id} className="flex items-center justify-between p-3 border border-gray-200 dark:border-gray-700 rounded">
                  <div className="flex items-center">
                    <DocumentTextIcon className="h-5 w-5 text-gray-400 dark:text-gray-500 mr-3" />
                    <div>
                      <p className="text-sm font-medium text-gray-900 dark:text-white">{report.title}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Created {formatDate(report.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => viewDocument('report', report.id, report.title)}
                      className="p-1 text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 rounded"
                      title="View document"
                    >
                      <EyeIcon className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => downloadDocument('report', report.id, report.title)}
                      className="p-1 text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 rounded"
                      title="Download document"
                    >
                      <ArrowDownTrayIcon className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-gray-500 dark:text-gray-400">No reports available</p>
          )}
        </div>
      </div>

      {/* Scope Management */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white">Testing Scope</h3>
          <div className="flex space-x-3">
            <button
              onClick={() => setShowFileUpload(true)}
              className="inline-flex items-center px-3 py-2 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-md shadow-sm text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700"
            >
              <DocumentArrowUpIcon className="h-4 w-4 mr-2" />
              Import File
            </button>
            <button
              onClick={() => { resetScopeForm(); setShowScopeModal(true); }}
              className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
            >
              <PlusIcon className="h-4 w-4 mr-2" />
              Add Scope
            </button>
          </div>
        </div>
        
        {engagement.scopes && engagement.scopes.length > 0 ? (
          <div className="space-y-3">
            {/* Summary Stats */}
            <div className="grid grid-cols-3 gap-4 mb-4 p-3 bg-gray-50 dark:bg-gray-700 rounded">
              <div className="text-center">
                <p className="text-lg font-semibold text-gray-900 dark:text-white">{engagement.scopes.length}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Total Items</p>
              </div>
              <div className="text-center">
                <p className="text-lg font-semibold text-green-600">{engagement.scopes.filter(s => s.inScope).length}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">In Scope</p>
              </div>
              <div className="text-center">
                <p className="text-lg font-semibold text-red-600">{engagement.scopes.filter(s => !s.inScope).length}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Out of Scope</p>
              </div>
            </div>

            {/* Scope Items - Compact List for Large Datasets */}
            <div className="max-h-96 overflow-y-auto border border-gray-200 dark:border-gray-700 rounded">
              {engagement.scopes.map((scope, index) => {
                const IconComponent = assetTypeIcons[scope.assetType] || ServerIcon;
                return (
                  <div key={scope.id} className={`flex items-center justify-between p-3 hover:bg-gray-50 dark:hover:bg-gray-700 ${index !== engagement.scopes.length - 1 ? 'border-b border-gray-200 dark:border-gray-700' : ''}`}>
                    <div className="flex items-center space-x-3 flex-1 min-w-0">
                      <IconComponent className="h-4 w-4 text-gray-400 dark:text-gray-500 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2">
                          <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                            {scope.address}
                          </p>
                          <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium flex-shrink-0 ${
                            scope.inScope 
                              ? 'bg-green-100 text-green-700 dark:bg-green-800 dark:text-green-100'
                              : 'bg-red-100 text-red-700 dark:bg-red-800 dark:text-red-100'
                          }`}>
                            {scope.inScope ? 'IN' : 'OUT'}
                          </span>
                          <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium flex-shrink-0 ${
                            scope.criticality === 'CRITICAL' ? 'bg-red-100 text-red-700' :
                            scope.criticality === 'HIGH' ? 'bg-orange-100 text-orange-700' :
                            scope.criticality === 'MEDIUM' ? 'bg-yellow-100 text-yellow-700' :
                            'bg-gray-100 text-gray-700'
                          }`}>
                            {scope.criticality.charAt(0)}
                          </span>
                        </div>
                        {scope.description && (
                          <p className="text-xs text-gray-500 dark:text-gray-400 truncate mt-1">
                            {scope.description}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center space-x-1 ml-2 flex-shrink-0">
                      <button
                        onClick={() => openEditScopeModal(scope)}
                        className="p-1 text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 rounded"
                        title="Edit scope"
                      >
                        <PencilIcon className="h-3 w-3" />
                      </button>
                      <button
                        onClick={() => handleDeleteScope(scope.id)}
                        className="p-1 text-red-600 hover:text-red-800 hover:bg-red-50 rounded"
                        title="Delete scope"
                      >
                        <TrashIcon className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            <ServerIcon className="mx-auto h-12 w-12 text-gray-400 dark:text-gray-500 mb-2" />
            <p>No scope defined for this engagement</p>
            <p className="text-sm">Add scope items to define what will be tested</p>
          </div>
        )}
      </div>

      {/* Document Viewer Modal */}
      {viewerOpen && viewerData && (
        <DocumentViewer
          isOpen={viewerOpen}
          onClose={() => setViewerOpen(false)}
          documentType={viewerData.type}
          documentId={viewerData.docId}
          title={viewerData.title}
        />
      )}

      {/* Scope Add/Edit Modal */}
      {showScopeModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75" onClick={() => setShowScopeModal(false)}></div>
            
            <div className="inline-block align-bottom bg-white dark:bg-gray-800 rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
              <form onSubmit={handleScopeSubmit}>
                <div className="bg-white dark:bg-gray-800 px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                  <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-white mb-4">
                    {editingScope ? 'Edit Scope' : 'Add New Scope'}
                  </h3>
                  
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Address/Target *
                      </label>
                      <input
                        type="text"
                        value={scopeFormData.address}
                        onChange={(e) => setScopeFormData({ ...scopeFormData, address: e.target.value })}
                        className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                        placeholder="e.g., 192.168.1.0/24, example.com, api.company.com"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Description *
                      </label>
                      <textarea
                        value={scopeFormData.description}
                        onChange={(e) => setScopeFormData({ ...scopeFormData, description: e.target.value })}
                        className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                        rows={3}
                        placeholder="Describe what this target is..."
                        required
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          In Scope
                        </label>
                        <select
                          value={scopeFormData.inScope}
                          onChange={(e) => setScopeFormData({ ...scopeFormData, inScope: e.target.value === 'true' })}
                          className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                        >
                          <option value="true">Yes - In Scope</option>
                          <option value="false">No - Out of Scope</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Asset Type
                        </label>
                        <select
                          value={scopeFormData.assetType}
                          onChange={(e) => setScopeFormData({ ...scopeFormData, assetType: e.target.value })}
                          className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                        >
                          <option value="NETWORK">Network</option>
                          <option value="WEB_APPLICATION">Web Application</option>
                          <option value="MOBILE_APP">Mobile App</option>
                          <option value="CLOUD_RESOURCE">Cloud Resource</option>
                          <option value="API">API</option>
                          <option value="INFRASTRUCTURE">Infrastructure</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Environment
                        </label>
                        <select
                          value={scopeFormData.environment}
                          onChange={(e) => setScopeFormData({ ...scopeFormData, environment: e.target.value })}
                          className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                        >
                          <option value="PRODUCTION">Production</option>
                          <option value="STAGING">Staging</option>
                          <option value="DEVELOPMENT">Development</option>
                          <option value="TESTING">Testing</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Criticality
                        </label>
                        <select
                          value={scopeFormData.criticality}
                          onChange={(e) => setScopeFormData({ ...scopeFormData, criticality: e.target.value })}
                          className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                        >
                          <option value="LOW">Low</option>
                          <option value="MEDIUM">Medium</option>
                          <option value="HIGH">High</option>
                          <option value="CRITICAL">Critical</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Notes
                      </label>
                      <textarea
                        value={scopeFormData.notes}
                        onChange={(e) => setScopeFormData({ ...scopeFormData, notes: e.target.value })}
                        className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                        rows={2}
                        placeholder="Additional notes or restrictions..."
                      />
                    </div>
                  </div>
                </div>

                <div className="bg-gray-50 dark:bg-gray-700 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                  <button
                    type="submit"
                    className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-indigo-600 text-base font-medium text-white hover:bg-indigo-700 sm:ml-3 sm:w-auto sm:text-sm"
                  >
                    {editingScope ? 'Update' : 'Add'} Scope
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowScopeModal(false)}
                    className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 dark:border-gray-600 shadow-sm px-4 py-2 bg-white dark:bg-gray-800 text-base font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* File Upload Modal */}
      <ScopeFileUpload
        isOpen={showFileUpload}
        onClose={() => setShowFileUpload(false)}
        onScopesExtracted={handleBulkImport}
        selectedEngagement={id}
      />
    </div>
  );
};

export default EngagementDetails;