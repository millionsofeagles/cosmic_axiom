import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';

// Simple date formatting function
const formatDate = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'short', 
    day: 'numeric' 
  });
};

// Get personalized greeting based on time of day
const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};
import { 
  CalendarIcon, 
  DocumentTextIcon, 
  CheckCircleIcon,
  ClockIcon,
  ExclamationCircleIcon,
  ShieldCheckIcon,
  BuildingOfficeIcon,
  XCircleIcon,
  EyeIcon
} from '@heroicons/react/24/outline';

// Helper function to get engagement status styling
const getStatusStyles = (status) => {
  switch (status) {
    case 'COMPLETED':
      return {
        icon: CheckCircleIcon,
        className: 'text-green-600 bg-green-50 border-green-200 dark:text-green-400 dark:bg-green-900/20 dark:border-green-800'
      };
    case 'ACTIVE':
      return {
        icon: ExclamationCircleIcon,
        className: 'text-blue-600 bg-blue-50 border-blue-200 dark:text-blue-400 dark:bg-blue-900/20 dark:border-blue-800'
      };
    case 'PLANNED':
      return {
        icon: ClockIcon,
        className: 'text-yellow-600 bg-yellow-50 border-yellow-200 dark:text-yellow-400 dark:bg-yellow-900/20 dark:border-yellow-800'
      };
    case 'CANCELED':
      return {
        icon: XCircleIcon,
        className: 'text-red-600 bg-red-50 border-red-200 dark:text-red-400 dark:bg-red-900/20 dark:border-red-800'
      };
    default:
      return {
        icon: DocumentTextIcon,
        className: 'text-gray-600 bg-gray-50 border-gray-200 dark:text-gray-400 dark:bg-gray-900/20 dark:border-gray-800'
      };
  }
};

const CustomerDashboard = () => {
  const [engagements, setEngagements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [user, setUser] = useState(null);

  useEffect(() => {
    // Get user info from token
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const decoded = jwtDecode(token);
        setUser(decoded);
      } catch (err) {
        console.error('Failed to decode token:', err);
      }
    }
    
    fetchEngagements();
  }, []);

  const fetchEngagements = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${import.meta.env.VITE_SATELLITE_URL}/portal/engagements`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch engagements');
      }

      const data = await response.json();
      setEngagements(data);
      setError(null);
    } catch (err) {
      setError('Failed to load engagements');
      console.error('Error fetching engagements:', err);
    } finally {
      setLoading(false);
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

  const activeEngagements = engagements.filter(e => e.status === 'ACTIVE');
  const completedEngagements = engagements.filter(e => e.status === 'COMPLETED');

  return (
    <div className="space-y-6">
      {/* Personalized Header */}
      <div className="bg-gradient-to-r from-indigo-50 to-blue-50 dark:from-gray-800 dark:to-gray-700 rounded-lg p-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              {getGreeting()} {user?.name || 'User'}!
            </h1>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
              Here's your security assessment overview. Stay on top of your penetration testing engagements and access your reports.
            </p>
            {user?.name && (
              <div className="mt-3 text-xs text-gray-500 dark:text-gray-400">
                Last login: {user.lastLogin ? formatDate(user.lastLogin) : 'Welcome!'}
              </div>
            )}
          </div>
          <div className="text-right">
            <div className="text-sm font-medium text-gray-900 dark:text-white">
              {new Date().toLocaleDateString('en-US', { 
                weekday: 'long',
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {new Date().toLocaleTimeString('en-US', { 
                hour: '2-digit',
                minute: '2-digit'
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <div className="bg-white dark:bg-gray-800 overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <CalendarIcon className="h-6 w-6 text-gray-400 dark:text-gray-500" aria-hidden="true" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">Total Engagements</dt>
                  <dd className="text-lg font-medium text-gray-900 dark:text-white">{engagements.length}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <ExclamationCircleIcon className="h-6 w-6 text-green-600" aria-hidden="true" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">Active Engagements</dt>
                  <dd className="text-lg font-medium text-gray-900 dark:text-white">{activeEngagements.length}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <CheckCircleIcon className="h-6 w-6 text-gray-400 dark:text-gray-500" aria-hidden="true" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">Completed</dt>
                  <dd className="text-lg font-medium text-gray-900 dark:text-white">{completedEngagements.length}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions & Recent Activity */}
      {engagements.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Engagements */}
          <div className="lg:col-span-2">
            <h3 className="text-sm font-medium text-gray-900 dark:text-white mb-3">Recent Activity</h3>
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
              {engagements.slice(0, 3).map((engagement, index) => (
                <div key={engagement.id} className={`flex items-center justify-between py-2 ${index !== 2 ? 'border-b border-gray-100 dark:border-gray-700' : ''}`}>
                  <div className="flex items-center space-x-3">
                    <div className={`w-2 h-2 rounded-full ${
                      engagement.status === 'ACTIVE' ? 'bg-green-500' :
                      engagement.status === 'COMPLETED' ? 'bg-blue-500' :
                      'bg-yellow-500'
                    }`}></div>
                    <div>
                      <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                        {engagement.name}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {engagement.updatedAt ? formatDate(engagement.updatedAt) : 'Recently updated'}
                      </p>
                    </div>
                  </div>
                  <Link
                    to={`/portal/engagements/${engagement.id}`}
                    className="text-xs text-indigo-600 dark:text-indigo-400 hover:text-indigo-700"
                  >
                    View
                  </Link>
                </div>
              ))}
            </div>
          </div>

          {/* Pending Actions */}
          <div>
            <h3 className="text-sm font-medium text-gray-900 dark:text-white mb-3">Pending Actions</h3>
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
              {(() => {
                const pendingActions = [];
                
                // Check for active engagements
                activeEngagements.forEach(eng => {
                  pendingActions.push({
                    text: `Monitor progress on ${eng.name}`,
                    link: `/portal/engagements/${eng.id}`,
                    type: 'progress'
                  });
                });
                
                // Check for available reports to review
                engagements.forEach(eng => {
                  if (eng.reports && eng.reports.length > 0) {
                    eng.reports.forEach(report => {
                      pendingActions.push({
                        text: `Review ${report.title}`,
                        link: `/portal/engagements/${eng.id}`,
                        type: 'review'
                      });
                    });
                  }
                });
                
                if (pendingActions.length === 0) {
                  return (
                    <div className="text-center py-4">
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        No pending actions at this time
                      </p>
                    </div>
                  );
                }
                
                return (
                  <div className="space-y-2">
                    {pendingActions.slice(0, 5).map((action, index) => (
                      <div key={index} className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-700 last:border-b-0">
                        <span className="text-sm text-gray-700 dark:text-gray-300">
                          {action.text}
                        </span>
                        <Link
                          to={action.link}
                          className="text-xs text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 font-medium"
                        >
                          Take Action →
                        </Link>
                      </div>
                    ))}
                    {pendingActions.length > 5 && (
                      <div className="pt-2 text-xs text-gray-500 dark:text-gray-400 text-center">
                        +{pendingActions.length - 5} more actions
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* Engagements Grid */}
      <div>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-lg font-medium text-gray-900 dark:text-white">All Engagements</h2>
          <span className="text-sm text-gray-500 dark:text-gray-400">
            {engagements.length} engagement{engagements.length !== 1 ? 's' : ''}
          </span>
        </div>

        {engagements.length === 0 ? (
          <div className="text-center py-12">
            <CalendarIcon className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-gray-100">No engagements found</h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Contact your security team to get started with a penetration test
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {engagements.map((engagement) => {
              const statusStyle = getStatusStyles(engagement.status);
              const StatusIcon = statusStyle.icon;
              
              return (
                <div
                  key={engagement.id}
                  className="group relative bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-indigo-300 dark:hover:border-indigo-700 shadow-sm hover:shadow-lg transition-all duration-200 overflow-hidden"
                >
                  {/* Status Badge */}
                  <div className="absolute top-4 right-4">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${statusStyle.className}`}>
                      <StatusIcon className="w-3.5 h-3.5" />
                      {engagement.status === 'PLANNED' ? 'Planned' :
                       engagement.status === 'ACTIVE' ? 'Active' :
                       engagement.status === 'COMPLETED' ? 'Completed' :
                       engagement.status === 'CANCELED' ? 'Canceled' :
                       engagement.status}
                    </span>
                  </div>
                  
                  {/* Card Content */}
                  <div className="p-6">
                    {/* Header */}
                    <div className="mb-4">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 line-clamp-2 pr-24">
                        {engagement.name}
                      </h3>
                    </div>
                    
                    {/* Metadata Section */}
                    <div className="space-y-3 mb-6">
                      {/* Engagement Type */}
                      <div className="flex items-start gap-3">
                        <BuildingOfficeIcon className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                            {engagement.type ? engagement.type.replace(/_/g, ' ') : 'Security Assessment'}
                          </p>
                          {engagement.description && (
                            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                              {engagement.description}
                            </p>
                          )}
                        </div>
                      </div>
                      
                      {/* Dates */}
                      <div className="flex items-start gap-3">
                        <CalendarIcon className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                        <div className="flex-1 space-y-1">
                          {engagement.startDate && (
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-gray-500 dark:text-gray-400">Start Date</span>
                              <span className="text-gray-700 dark:text-gray-300">
                                {formatDate(engagement.startDate)}
                              </span>
                            </div>
                          )}
                          {engagement.endDate && (
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-gray-500 dark:text-gray-400">End Date</span>
                              <span className="text-gray-700 dark:text-gray-300">
                                {formatDate(engagement.endDate)}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Documents Count */}
                      {(engagement.reports?.length > 0 || engagement.roes?.length > 0) && (
                        <div className="flex items-start gap-3">
                          <DocumentTextIcon className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                          <div className="flex-1 flex flex-wrap gap-2">
                            {engagement.reports?.length > 0 && (
                              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-800 dark:text-blue-100">
                                {engagement.reports.length} Report{engagement.reports.length > 1 ? 's' : ''}
                              </span>
                            )}
                            {engagement.roes?.length > 0 && (
                              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800 dark:bg-purple-800 dark:text-purple-100">
                                {engagement.roes.length} RoE{engagement.roes.length > 1 ? 's' : ''}
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                    
                    {/* Actions */}
                    <div className="flex items-center justify-between pt-4 border-t border-gray-100 dark:border-gray-700">
                      <Link
                        to={`/portal/engagements/${engagement.id}`}
                        className="inline-flex items-center gap-2 text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors"
                      >
                        <EyeIcon className="w-4 h-4" />
                        View Details
                      </Link>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        Updated {engagement.updatedAt ? formatDate(engagement.updatedAt) : 'N/A'}
                      </div>
                    </div>
                  </div>
                  
                  {/* Hover Accent */}
                  <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-indigo-500 to-purple-500 transform scale-x-0 group-hover:scale-x-100 transition-transform duration-200 origin-left"></div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default CustomerDashboard;