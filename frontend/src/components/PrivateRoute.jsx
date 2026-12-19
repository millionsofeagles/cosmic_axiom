import { jwtDecode } from "jwt-decode";
import { Navigate, useLocation } from "react-router-dom";

const PrivateRoute = ({ children, requireAdmin = false, requireCustomer = false }) => {
    const token = localStorage.getItem("token");
    const location = useLocation();

    if (!token) {
        return <Navigate to="/" replace />;
    }

    try {
        const decoded = jwtDecode(token);
        const now = Math.floor(Date.now() / 1000);

        if (decoded.exp < now) {
            // Token is expired
            localStorage.removeItem("token");
            return <Navigate to="/" replace />;
        }

        // Check user type restrictions
        const isPortalUser = decoded.role === "CUSTOMER";
        const isAdminUser = decoded.role === "ADMIN" || decoded.role === "TESTER" || !decoded.role; // Support legacy tokens without role

        // If this is an admin route and user is a customer, redirect to customer portal
        if (requireAdmin && isPortalUser) {
            return <Navigate to="/portal/dashboard" replace />;
        }

        // If this is a customer route and user is an admin, redirect to admin dashboard
        if (requireCustomer && isAdminUser) {
            return <Navigate to="/dashboard" replace />;
        }

        // Auto-redirect based on user type if on wrong side
        if (location.pathname.startsWith('/portal') && isAdminUser) {
            return <Navigate to="/dashboard" replace />;
        }
        
        if (!location.pathname.startsWith('/portal') && isPortalUser && location.pathname !== '/') {
            return <Navigate to="/portal/dashboard" replace />;
        }

        return children;
    } catch (err) {
        // Invalid token
        localStorage.removeItem("token");
        return <Navigate to="/" replace />;
    }
};

export default PrivateRoute;
