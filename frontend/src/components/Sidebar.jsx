import {
    AlertTriangle,
    Book, ChevronDown, ChevronLeft, ChevronRight,
    Crosshair,
    FileText, Handshake,
    LayoutDashboard,
    Moon,
    Settings,
    Shield,
    Sun,
    Users
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";

const Sidebar = () => {
    const location = useLocation();
    const [collapsed, setCollapsed] = useState(false);
    const [pentestsOpen, setPentestsOpen] = useState(() => {
        return ["/engagements", "/findings", "/roe", "/reports"].some(p => location.pathname.startsWith(p));
    });
    const [isDarkMode, setIsDarkMode] = useState(() =>
        document.documentElement.classList.contains("dark")
    );

    const toggleSidebar = () => setCollapsed(!collapsed);

    const toggleTheme = () => {
        const html = document.documentElement;
        html.classList.toggle("dark");
        setIsDarkMode(!isDarkMode);
    };

    useEffect(() => {
        if (isDarkMode) {
            document.documentElement.classList.add("dark");
        } else {
            document.documentElement.classList.remove("dark");
        }
    }, [isDarkMode]);

    return (
        <aside
            className={`${collapsed ? "w-20" : "w-64"
                } bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 h-screen p-4 flex flex-col transition-all duration-300 border-r border-gray-200 dark:border-gray-700`}
        >
            {/* Menu Items */}
            <nav className="flex flex-col gap-6 flex-grow">
                <div className="flex items-center gap-4 hover:text-indigo-500">
                    <button
                        onClick={toggleSidebar}
                        className="text-gray-600 dark:text-gray-300 hover:text-indigo-500"
                    >
                        {collapsed ? <ChevronRight size={24} /> : <ChevronLeft size={24} />}
                    </button>
                </div>

                <Link to="/dashboard" className="flex items-center gap-4 hover:text-indigo-500">
                    <LayoutDashboard size={20} />
                    {!collapsed && <span>Dashboard</span>}
                </Link>

                <Link to="/customers" className="flex items-center gap-4 hover:text-indigo-500">
                    <Handshake size={20} />
                    {!collapsed && <span>Customers</span>}
                </Link>

                {/* Pentests group */}
                <div>
                    <button
                        onClick={() => setPentestsOpen(!pentestsOpen)}
                        className="flex items-center gap-4 hover:text-indigo-500 w-full text-left"
                    >
                        <Crosshair size={20} />
                        {!collapsed && (
                            <>
                                <span className="flex-1">Pentests</span>
                                <ChevronDown size={16} className={`transition-transform ${pentestsOpen ? "" : "-rotate-90"}`} />
                            </>
                        )}
                    </button>
                    {(pentestsOpen || collapsed) && (
                        <div className={`flex flex-col gap-4 ${collapsed ? "mt-4" : "mt-4 ml-6"}`}>
                            <Link to="/engagements" className="flex items-center gap-4 hover:text-indigo-500">
                                <Users size={18} />
                                {!collapsed && <span>Engagements</span>}
                            </Link>
                            <Link to="/roe" className="flex items-center gap-4 hover:text-indigo-500">
                                <Shield size={18} />
                                {!collapsed && <span>Rules of Engagement</span>}
                            </Link>
                            <Link to="/findings" className="flex items-center gap-4 hover:text-indigo-500">
                                <Book size={18} />
                                {!collapsed && <span>Findings</span>}
                            </Link>
                            <Link to="/reports" className="flex items-center gap-4 hover:text-indigo-500">
                                <FileText size={18} />
                                {!collapsed && <span>Reports</span>}
                            </Link>
                        </div>
                    )}
                </div>

                <Link to="/incidents" className="flex items-center gap-4 hover:text-indigo-500">
                    <AlertTriangle size={20} />
                    {!collapsed && <span>Incidents</span>}
                </Link>

                <div className="flex-grow" />

                <Link to="/admin" className="flex items-center gap-4 hover:text-indigo-500">
                    <Settings size={20} />
                    {!collapsed && <span>System Admin</span>}
                </Link>
            </nav>

            {/* Light/Dark Mode Toggle */}
            <button
                onClick={toggleTheme}
                className="flex items-center gap-2 mt-auto text-sm hover:text-indigo-500 border-none"
            >
                {isDarkMode ? <Moon size={18} /> : <Sun size={18} />}
                {!collapsed && <span>{isDarkMode ? "Light Mode" : "Dark Mode"}</span>}
            </button>
        </aside>
    );
};

export default Sidebar;
