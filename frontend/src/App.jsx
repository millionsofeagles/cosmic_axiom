import { Route, BrowserRouter as Router, Routes } from 'react-router-dom';
import PrivateRoute from './components/PrivateRoute';
import DashboardLayout from './layouts/DashboardLayout';
import CustomerPortalLayout from './layouts/CustomerPortalLayout';
import Customers from './pages/Customers';
import Dashboard from './pages/Dashboard';
import Engagements from './pages/Engagements';
import Findings from './pages/Findings';
import Login from "./pages/Login";
import ReportDetails from "./pages/ReportDetails";
import Reports from './pages/Reports';
import ReportWriter from './pages/ReportWriter';
import SystemAdmin from './pages/SystemAdmin';
import FindingDetails from './pages/FindingDetails';
import MicroservicesTraining from './pages/MicroservicesTraining';
import RoEBuilder from './pages/RoEBuilder';
import RoEList from './pages/RoEList';
import RoEDetails from './pages/RoEDetails';
import CustomerDashboard from './pages/portal/CustomerDashboard';
import EngagementDetails from './pages/portal/EngagementDetails';
import Documents from './pages/portal/Documents';
import ScopeManagement from './pages/portal/ScopeManagement';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Login />} />
        
        {/* Admin Routes */}
        <Route path="/dashboard" element={<PrivateRoute requireAdmin><DashboardLayout><Dashboard /></DashboardLayout></PrivateRoute>} />
        <Route path="/reports" element={<PrivateRoute requireAdmin><Reports /></PrivateRoute>} />
        <Route path="/reports/:reportid" element={<PrivateRoute requireAdmin><ReportDetails /></PrivateRoute>} />
        <Route path="/findings" element={<PrivateRoute requireAdmin><Findings /></PrivateRoute>} />
        <Route path="/findings/:findingId" element={<PrivateRoute requireAdmin><FindingDetails /></PrivateRoute>} />
        <Route path="/engagements" element={<PrivateRoute requireAdmin><Engagements /></PrivateRoute>} />
        <Route path="/customers" element={<PrivateRoute requireAdmin><Customers /></PrivateRoute>} />
        <Route path="/report-writer/:reportId" element={<PrivateRoute requireAdmin><ReportWriter /></PrivateRoute>} />
        <Route path="/roe" element={<PrivateRoute requireAdmin><RoEList /></PrivateRoute>} />
        <Route path="/engagements/:engagementId/roe" element={<PrivateRoute requireAdmin><DashboardLayout><RoEList /></DashboardLayout></PrivateRoute>} />
        <Route path="/engagements/:engagementId/roe/:roeId" element={<PrivateRoute requireAdmin><DashboardLayout><RoEBuilder /></DashboardLayout></PrivateRoute>} />
        <Route path="/engagements/:engagementId/roe/:roeId/preview" element={<PrivateRoute requireAdmin><DashboardLayout><RoEDetails /></DashboardLayout></PrivateRoute>} />
        <Route path="/admin" element={<PrivateRoute requireAdmin><SystemAdmin/></PrivateRoute>} />
        
        {/* Customer Portal Routes */}
        <Route path="/portal" element={<PrivateRoute requireCustomer><CustomerPortalLayout /></PrivateRoute>}>
          <Route path="dashboard" element={<CustomerDashboard />} />
          <Route path="documents" element={<Documents />} />
          <Route path="scope" element={<ScopeManagement />} />
          <Route path="engagements/:id" element={<EngagementDetails />} />
        </Route>
        
        <Route path="/microservices-training" element={<MicroservicesTraining />} />
      </Routes>
    </Router>
  );
}

export default App;
