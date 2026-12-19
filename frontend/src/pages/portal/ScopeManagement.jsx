import { useState, useEffect } from 'react';
import ScopeFileUpload from '../../components/ScopeFileUpload';
import { 
  PlusIcon, 
  PencilIcon, 
  TrashIcon,
  GlobeAltIcon,
  ServerIcon,
  DevicePhoneMobileIcon,
  CloudIcon,
  ExclamationTriangleIcon,
  DocumentArrowUpIcon
} from '@heroicons/react/24/outline';

const assetTypeIcons = {
  NETWORK: ServerIcon,
  WEB_APPLICATION: GlobeAltIcon,
  MOBILE_APP: DevicePhoneMobileIcon,
  CLOUD_RESOURCE: CloudIcon,
  API: ServerIcon,
  INFRASTRUCTURE: ServerIcon
};

const ScopeManagement = () => {
  const [engagements, setEngagements] = useState([]);
  const [selectedEngagement, setSelectedEngagement] = useState('');
  const [scopes, setScopes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showFileUpload, setShowFileUpload] = useState(false);
  const [editingScope, setEditingScope] = useState(null);
  const [formData, setFormData] = useState({
    address: '',
    description: '',
    inScope: true,
    notes: '',
    environment: 'PRODUCTION',
    criticality: 'MEDIUM',
    assetType: 'NETWORK',
    techStack: [],
    authBoundary: '',
    dataClassification: 'INTERNAL',
    geoRestrictions: null,
    thirdPartyDeps: []
  });

  useEffect(() => {
    fetchEngagements();
  }, []);

  useEffect(() => {
    if (selectedEngagement) {
      fetchScopes(selectedEngagement);
    }
  }, [selectedEngagement]);

  const fetchEngagements = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${import.meta.env.VITE_SATELLITE_URL}/portal/engagements`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) throw new Error('Failed to fetch engagements');
      
      const data = await response.json();
      setEngagements(data);
      if (data.length > 0 && !selectedEngagement) {
        setSelectedEngagement(data[0].id);
      }
    } catch (err) {
      setError('Failed to load engagements');
      console.error('Error fetching engagements:', err);
    }
  };

  const fetchScopes = async (engagementId) => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${import.meta.env.VITE_SATELLITE_URL}/scope/engagement/${engagementId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) throw new Error('Failed to fetch scopes');
      
      const data = await response.json();
      setScopes(data);
      setError(null);
    } catch (err) {
      setError('Failed to load scopes');
      console.error('Error fetching scopes:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const token = localStorage.getItem('token');
      const payload = {
        ...formData,
        engagementId: selectedEngagement,
        techStack: formData.techStack.length > 0 ? formData.techStack : [],
        thirdPartyDeps: formData.thirdPartyDeps.length > 0 ? formData.thirdPartyDeps : []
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

      await fetchScopes(selectedEngagement);
      setShowModal(false);
      resetForm();
    } catch (err) {
      setError('Failed to save scope');
      console.error('Error saving scope:', err);
    }
  };

  const handleDelete = async (scopeId) => {
    if (!confirm('Are you sure you want to delete this scope entry?')) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${import.meta.env.VITE_SATELLITE_URL}/scope/${scopeId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) throw new Error('Failed to delete scope');

      await fetchScopes(selectedEngagement);
    } catch (err) {
      setError('Failed to delete scope');
      console.error('Error deleting scope:', err);
    }
  };

  const resetForm = () => {
    setFormData({
      address: '',
      description: '',
      inScope: true,
      notes: '',
      environment: 'PRODUCTION',
      criticality: 'MEDIUM',
      assetType: 'NETWORK',
      techStack: [],
      authBoundary: '',
      dataClassification: 'INTERNAL',
      geoRestrictions: null,
      thirdPartyDeps: []
    });
    setEditingScope(null);
  };

  const openEditModal = (scope) => {
    setEditingScope(scope);
    setFormData({
      address: scope.address || '',
      description: scope.description || '',
      inScope: scope.inScope ?? true,
      notes: scope.notes || '',
      environment: scope.environment || 'PRODUCTION',
      criticality: scope.criticality || 'MEDIUM',
      assetType: scope.assetType || 'NETWORK',
      techStack: Array.isArray(scope.techStack) ? scope.techStack : [],
      authBoundary: scope.authBoundary || '',
      dataClassification: scope.dataClassification || 'INTERNAL',
      geoRestrictions: scope.geoRestrictions || null,
      thirdPartyDeps: Array.isArray(scope.thirdPartyDeps) ? scope.thirdPartyDeps : []
    });
    setShowModal(true);
  };

  const handleArrayInput = (field, value) => {
    const items = value.split(',').map(item => item.trim()).filter(item => item);
    setFormData({ ...formData, [field]: items });
  };

  const handleBulkImport = async (scopes) => {
    try {
      const token = localStorage.getItem('token');
      
      // Import scopes one by one (could be optimized with a bulk endpoint)
      for (const scope of scopes) {
        const payload = {
          ...scope,
          engagementId: selectedEngagement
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

      // Refresh the scopes list
      await fetchScopes(selectedEngagement);
      setShowFileUpload(false);
    } catch (err) {
      setError('Failed to import scopes from file');
      console.error('Bulk import error:', err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Scope Management</h1>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
            Manage testing scope for your security assessments
          </p>
        </div>
        <div className="flex space-x-3">
          <button
            onClick={() => setShowFileUpload(true)}
            disabled={!selectedEngagement}
            className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-md shadow-sm text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <DocumentArrowUpIcon className="h-4 w-4 mr-2" />
            Import from File
          </button>
          <button
            onClick={() => { resetForm(); setShowModal(true); }}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700"
          >
            <PlusIcon className="h-4 w-4 mr-2" />
            Add Scope
          </button>
        </div>
      </div>

      {/* Engagement Selector */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Select Engagement
        </label>
        <select
          value={selectedEngagement}
          onChange={(e) => setSelectedEngagement(e.target.value)}
          className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
        >
          <option value="">Choose an engagement...</option>
          {engagements.map(eng => (
            <option key={eng.id} value={eng.id}>{eng.name}</option>
          ))}
        </select>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      {/* Scopes List */}
      {selectedEngagement && (
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">
              Testing Scope ({scopes.length} items)
            </h3>
          </div>
          
          {loading ? (
            <div className="flex justify-center items-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
            </div>
          ) : scopes.length > 0 ? (
            <div className="divide-y divide-gray-200 dark:divide-gray-700">
              {scopes.map((scope) => {
                const IconComponent = assetTypeIcons[scope.assetType] || ServerIcon;
                return (
                  <div key={scope.id} className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start space-x-3 flex-1">
                        <IconComponent className="h-6 w-6 text-gray-400 dark:text-gray-500 mt-0.5" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-3 mb-2">
                            <h4 className="text-sm font-medium text-gray-900 dark:text-white">
                              {scope.address}
                            </h4>
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              scope.inScope 
                                ? 'bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100'
                                : 'bg-red-100 text-red-800 dark:bg-red-800 dark:text-red-100'
                            }`}>
                              {scope.inScope ? 'In Scope' : 'Out of Scope'}
                            </span>
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              scope.criticality === 'CRITICAL' ? 'bg-red-100 text-red-800' :
                              scope.criticality === 'HIGH' ? 'bg-orange-100 text-orange-800' :
                              scope.criticality === 'MEDIUM' ? 'bg-yellow-100 text-yellow-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {scope.criticality}
                            </span>
                          </div>
                          <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                            {scope.description}
                          </p>
                          <div className="flex flex-wrap gap-2 text-xs text-gray-500 dark:text-gray-400">
                            <span>{scope.assetType?.replace(/_/g, ' ')}</span>
                            <span>•</span>
                            <span>{scope.environment}</span>
                            {scope.dataClassification && (
                              <>
                                <span>•</span>
                                <span>{scope.dataClassification}</span>
                              </>
                            )}
                          </div>
                          {scope.notes && (
                            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400 italic">
                              {scope.notes}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center space-x-2 ml-4">
                        <button
                          onClick={() => openEditModal(scope)}
                          className="text-indigo-600 hover:text-indigo-900 dark:text-indigo-400 dark:hover:text-indigo-300"
                        >
                          <PencilIcon className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(scope.id)}
                          className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                        >
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12">
              <ExclamationTriangleIcon className="mx-auto h-12 w-12 text-gray-400 dark:text-gray-500" />
              <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No scope defined</h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Add scope items to define what will be tested in this engagement.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75" onClick={() => setShowModal(false)}></div>
            
            <div className="inline-block align-bottom bg-white dark:bg-gray-800 rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
              <form onSubmit={handleSubmit}>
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
                        value={formData.address}
                        onChange={(e) => setFormData({ ...formData, address: e.target.value })}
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
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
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
                          value={formData.inScope}
                          onChange={(e) => setFormData({ ...formData, inScope: e.target.value === 'true' })}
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
                          value={formData.assetType}
                          onChange={(e) => setFormData({ ...formData, assetType: e.target.value })}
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
                          value={formData.environment}
                          onChange={(e) => setFormData({ ...formData, environment: e.target.value })}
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
                          value={formData.criticality}
                          onChange={(e) => setFormData({ ...formData, criticality: e.target.value })}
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
                        Technology Stack
                      </label>
                      <input
                        type="text"
                        value={formData.techStack.join(', ')}
                        onChange={(e) => handleArrayInput('techStack', e.target.value)}
                        className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                        placeholder="e.g., React, Node.js, PostgreSQL (comma-separated)"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Notes
                      </label>
                      <textarea
                        value={formData.notes}
                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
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
                    onClick={() => setShowModal(false)}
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
        selectedEngagement={selectedEngagement}
      />
    </div>
  );
};

export default ScopeManagement;