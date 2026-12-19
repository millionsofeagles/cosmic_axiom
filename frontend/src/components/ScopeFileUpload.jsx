import { useState } from 'react';
import {
  CloudArrowUpIcon,
  DocumentTextIcon,
  XMarkIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  ArrowDownTrayIcon
} from '@heroicons/react/24/outline';

const ScopeFileUpload = ({ isOpen, onClose, onScopesExtracted, selectedEngagement }) => {
  const [file, setFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [extractedScopes, setExtractedScopes] = useState([]);
  const [parseError, setParseError] = useState(null);
  const [importSettings, setImportSettings] = useState({
    hasHeaders: true,
    addressColumn: 0,
    descriptionColumn: 1,
    inScopeColumn: 2,
    notesColumn: 3,
    assetTypeColumn: 4,
    environmentColumn: 5,
    criticalityColumn: 6
  });

  const supportedFormats = [
    { ext: '.csv', description: 'Comma-separated values' },
    { ext: '.txt', description: 'Plain text (one IP/domain per line)' },
    { ext: '.xlsx', description: 'Excel spreadsheet' },
    { ext: '.json', description: 'JSON format' }
  ];

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
      setFile(droppedFile);
      parseFile(droppedFile);
    }
  };

  const handleFileSelect = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      parseFile(selectedFile);
    }
  };

  const parseFile = async (file) => {
    setParsing(true);
    setParseError(null);
    setExtractedScopes([]);

    try {
      const extension = file.name.toLowerCase().split('.').pop();
      let scopes = [];

      switch (extension) {
        case 'txt':
          scopes = await parseTxtFile(file);
          break;
        case 'csv':
          scopes = await parseCsvFile(file);
          break;
        case 'xlsx':
          scopes = await parseExcelFile(file);
          break;
        case 'json':
          scopes = await parseJsonFile(file);
          break;
        default:
          throw new Error(`Unsupported file format: .${extension}`);
      }

      setExtractedScopes(scopes);
    } catch (error) {
      setParseError(error.message);
      console.error('File parsing error:', error);
    } finally {
      setParsing(false);
    }
  };

  const parseTxtFile = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const text = e.target.result;
          const lines = text.split('\n').filter(line => line.trim());
          const scopes = lines.map((line, index) => ({
            id: `temp-${index}`,
            address: line.trim(),
            description: `Imported from ${file.name}`,
            inScope: true,
            notes: '',
            environment: 'PRODUCTION',
            criticality: 'MEDIUM',
            assetType: 'NETWORK',
            techStack: [],
            authBoundary: '',
            dataClassification: 'INTERNAL',
            thirdPartyDeps: []
          }));
          resolve(scopes);
        } catch (error) {
          reject(new Error('Failed to parse text file: ' + error.message));
        }
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsText(file);
    });
  };

  const parseCsvFile = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const text = e.target.result;
          const lines = text.split('\n').filter(line => line.trim());
          
          // Skip header row if specified
          const dataLines = importSettings.hasHeaders ? lines.slice(1) : lines;
          
          const scopes = dataLines.map((line, index) => {
            const columns = line.split(',').map(col => col.trim().replace(/^"|"$/g, ''));
            
            return {
              id: `temp-${index}`,
              address: columns[importSettings.addressColumn] || '',
              description: columns[importSettings.descriptionColumn] || `Imported from ${file.name}`,
              inScope: columns[importSettings.inScopeColumn] ? 
                ['true', 'yes', '1', 'in'].includes(columns[importSettings.inScopeColumn].toLowerCase()) : true,
              notes: columns[importSettings.notesColumn] || '',
              environment: columns[importSettings.environmentColumn] || 'PRODUCTION',
              criticality: columns[importSettings.criticalityColumn] || 'MEDIUM',
              assetType: columns[importSettings.assetTypeColumn] || 'NETWORK',
              techStack: [],
              authBoundary: '',
              dataClassification: 'INTERNAL',
              thirdPartyDeps: []
            };
          }).filter(scope => scope.address); // Remove empty addresses
          
          resolve(scopes);
        } catch (error) {
          reject(new Error('Failed to parse CSV file: ' + error.message));
        }
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsText(file);
    });
  };

  const parseExcelFile = async (file) => {
    // For now, treat Excel as CSV (simplified)
    // In a real implementation, you'd use a library like 'xlsx'
    throw new Error('Excel file support requires additional libraries. Please export as CSV for now.');
  };

  const parseJsonFile = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const jsonData = JSON.parse(e.target.result);
          
          // Handle array of objects
          if (Array.isArray(jsonData)) {
            const scopes = jsonData.map((item, index) => ({
              id: `temp-${index}`,
              address: item.address || item.ip || item.target || item.host || '',
              description: item.description || item.desc || `Imported from ${file.name}`,
              inScope: item.inScope !== undefined ? item.inScope : true,
              notes: item.notes || item.comments || '',
              environment: item.environment || 'PRODUCTION',
              criticality: item.criticality || item.priority || 'MEDIUM',
              assetType: item.assetType || item.type || 'NETWORK',
              techStack: Array.isArray(item.techStack) ? item.techStack : [],
              authBoundary: item.authBoundary || '',
              dataClassification: item.dataClassification || 'INTERNAL',
              thirdPartyDeps: Array.isArray(item.thirdPartyDeps) ? item.thirdPartyDeps : []
            })).filter(scope => scope.address);
            
            resolve(scopes);
          } else {
            throw new Error('JSON file must contain an array of scope objects');
          }
        } catch (error) {
          reject(new Error('Failed to parse JSON file: ' + error.message));
        }
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsText(file);
    });
  };

  const handleImport = () => {
    if (extractedScopes.length > 0 && selectedEngagement) {
      onScopesExtracted(extractedScopes.map(scope => ({
        ...scope,
        engagementId: selectedEngagement
      })));
      handleClose();
    }
  };

  const handleClose = () => {
    setFile(null);
    setExtractedScopes([]);
    setParseError(null);
    setParsing(false);
    onClose();
  };

  const downloadTemplate = () => {
    const csvContent = `address,description,inScope,notes,assetType,environment,criticality
192.168.1.0/24,Internal network,true,Primary network segment,NETWORK,PRODUCTION,HIGH
api.example.com,Main API endpoint,true,Customer-facing API,API,PRODUCTION,CRITICAL
staging.example.com,Staging environment,false,Out of scope for this test,WEB_APPLICATION,STAGING,LOW`;
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'scope-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75" onClick={handleClose}></div>
        
        <div className="inline-block align-bottom bg-white dark:bg-gray-800 rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-4xl sm:w-full">
          <div className="bg-white dark:bg-gray-800 px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-white">
                Import Scope from File
              </h3>
              <button
                onClick={handleClose}
                className="bg-white dark:bg-gray-700 rounded-md text-gray-400 hover:text-gray-600 focus:outline-none"
              >
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>

            {/* File Upload Area */}
            {!file && (
              <div
                className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                  isDragging 
                    ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-900' 
                    : 'border-gray-300 dark:border-gray-600 hover:border-gray-400'
                }`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
              >
                <CloudArrowUpIcon className="mx-auto h-12 w-12 text-gray-400 dark:text-gray-500" />
                <div className="mt-4">
                  <label className="cursor-pointer">
                    <span className="text-indigo-600 hover:text-indigo-500 font-medium">
                      Choose a file
                    </span>
                    <span className="text-gray-500 dark:text-gray-400"> or drag and drop</span>
                    <input
                      type="file"
                      className="hidden"
                      accept=".csv,.txt,.xlsx,.json"
                      onChange={handleFileSelect}
                    />
                  </label>
                </div>
                
                <div className="mt-4">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Supported formats:</p>
                  <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                    {supportedFormats.map((format) => (
                      <div key={format.ext} className="text-gray-600 dark:text-gray-300">
                        <span className="font-medium">{format.ext}</span> - {format.description}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-4">
                  <button
                    onClick={downloadTemplate}
                    className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                  >
                    <ArrowDownTrayIcon className="h-4 w-4 mr-2" />
                    Download CSV Template
                  </button>
                </div>
              </div>
            )}

            {/* File Processing */}
            {file && (
              <div className="space-y-6">
                <div className="flex items-center space-x-3 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                  <DocumentTextIcon className="h-6 w-6 text-gray-400" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">{file.name}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {(file.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                  <button
                    onClick={() => setFile(null)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <XMarkIcon className="h-5 w-5" />
                  </button>
                </div>

                {/* Parsing Status */}
                {parsing && (
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                    <span className="ml-3 text-sm text-gray-600 dark:text-gray-400">Parsing file...</span>
                  </div>
                )}

                {/* Parse Error */}
                {parseError && (
                  <div className="flex items-center space-x-3 p-4 bg-red-50 dark:bg-red-900 rounded-lg">
                    <ExclamationTriangleIcon className="h-6 w-6 text-red-600" />
                    <div>
                      <p className="text-sm font-medium text-red-800 dark:text-red-200">Parse Error</p>
                      <p className="text-sm text-red-600 dark:text-red-300">{parseError}</p>
                    </div>
                  </div>
                )}

                {/* Column Mapping for CSV */}
                {file.name.toLowerCase().endsWith('.csv') && !parsing && !parseError && (
                  <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                    <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-3">
                      Column Mapping
                    </h4>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          checked={importSettings.hasHeaders}
                          onChange={(e) => setImportSettings({...importSettings, hasHeaders: e.target.checked})}
                          className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                        />
                        <span className="ml-2 text-gray-700 dark:text-gray-300">File has headers</span>
                      </label>
                    </div>
                  </div>
                )}

                {/* Extracted Scopes Preview */}
                {extractedScopes.length > 0 && (
                  <div className="border border-gray-200 dark:border-gray-700 rounded-lg">
                    <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700">
                      <div className="flex items-center space-x-2">
                        <CheckCircleIcon className="h-5 w-5 text-green-600" />
                        <h4 className="text-sm font-medium text-gray-900 dark:text-white">
                          Extracted {extractedScopes.length} scope entries
                        </h4>
                      </div>
                    </div>
                    <div className="max-h-64 overflow-y-auto">
                      {extractedScopes.slice(0, 10).map((scope, index) => (
                        <div key={index} className="px-4 py-3 border-b border-gray-100 dark:border-gray-700 last:border-b-0">
                          <div className="flex items-center space-x-3">
                            <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                              scope.inScope ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                            }`}>
                              {scope.inScope ? 'In Scope' : 'Out of Scope'}
                            </span>
                            <span className="text-sm font-medium text-gray-900 dark:text-white">
                              {scope.address}
                            </span>
                            <span className="text-xs text-gray-500 dark:text-gray-400">
                              {scope.assetType}
                            </span>
                          </div>
                          {scope.description && (
                            <p className="mt-1 text-xs text-gray-600 dark:text-gray-400">
                              {scope.description}
                            </p>
                          )}
                        </div>
                      ))}
                      {extractedScopes.length > 10 && (
                        <div className="px-4 py-3 text-center text-sm text-gray-500 dark:text-gray-400">
                          ... and {extractedScopes.length - 10} more entries
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="bg-gray-50 dark:bg-gray-700 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
            <button
              onClick={handleImport}
              disabled={extractedScopes.length === 0 || !selectedEngagement}
              className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-indigo-600 text-base font-medium text-white hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed sm:ml-3 sm:w-auto sm:text-sm"
            >
              Import {extractedScopes.length} Scopes
            </button>
            <button
              onClick={handleClose}
              className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ScopeFileUpload;