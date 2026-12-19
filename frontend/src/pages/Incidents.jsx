import { AlertTriangle, Plus, Search, Filter, ChevronDown, ChevronUp } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import NewEngagementModal from "../components/NewEngagementModal";
import DashboardLayout from "../layouts/DashboardLayout";

const phaseColors = {
    DETECTION: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300",
    TRIAGE: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300",
    CONTAINMENT: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300",
    ERADICATION: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300",
    RECOVERY: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300",
    POST_INCIDENT: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-300",
    CLOSED: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300",
};

const severityColors = {
    P1: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300",
    P2: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300",
    P3: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300",
    P4: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300",
};

function Incidents() {
    const [engagements, setEngagements] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [search, setSearch] = useState("");
    const [phaseFilter, setPhaseFilter] = useState("");
    const [sortKey, setSortKey] = useState("startDate");
    const [sortOrder, setSortOrder] = useState("desc");
    const navigate = useNavigate();
    const token = localStorage.getItem("token");

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [engRes, custRes] = await Promise.all([
                    fetch(`${import.meta.env.VITE_SATELLITE_URL}/engagement`, {
                        headers: { Authorization: `Bearer ${token}` },
                    }),
                    fetch(`${import.meta.env.VITE_SATELLITE_URL}/customer`, {
                        headers: { Authorization: `Bearer ${token}` },
                    }),
                ]);
                const engData = await engRes.json();
                const custData = await custRes.json();
                setEngagements(engData.filter(e => e.type === "INCIDENT_RESPONSE"));
                setCustomers(custData);
            } catch (err) {
                console.error("Error fetching data:", err);
            }
        };
        fetchData();
    }, []);

    const handleSaveEngagement = async (data) => {
        try {
            const res = await fetch(`${import.meta.env.VITE_SATELLITE_URL}/engagement`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ ...data, type: "INCIDENT_RESPONSE" }),
            });
            if (!res.ok) throw new Error("Failed to create incident");
            const created = await res.json();
            navigate(`/incidents/${created.id}`);
        } catch (err) {
            console.error("Error creating incident:", err);
        }
    };

    const filtered = engagements
        .filter((e) => {
            const matchesSearch = search === "" ||
                e.name.toLowerCase().includes(search.toLowerCase()) ||
                e.customer?.toLowerCase().includes(search.toLowerCase());
            const matchesPhase = phaseFilter === "" || e.incident?.phase === phaseFilter;
            return matchesSearch && matchesPhase;
        })
        .sort((a, b) => {
            const aVal = a[sortKey];
            const bVal = b[sortKey];
            if (aVal < bVal) return sortOrder === "asc" ? -1 : 1;
            if (aVal > bVal) return sortOrder === "asc" ? 1 : -1;
            return 0;
        });

    const phaseCounts = engagements.reduce((acc, e) => {
        const phase = e.incident?.phase || "UNKNOWN";
        acc[phase] = (acc[phase] || 0) + 1;
        return acc;
    }, {});

    const toggleSort = (key) => {
        if (sortKey === key) {
            setSortOrder(sortOrder === "asc" ? "desc" : "asc");
        } else {
            setSortKey(key);
            setSortOrder("asc");
        }
    };

    const caret = (key) =>
        sortKey === key ? (sortOrder === "asc" ? <ChevronUp className="inline w-4 h-4 ml-1" /> : <ChevronDown className="inline w-4 h-4 ml-1" />) : "";

    return (
        <DashboardLayout>
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Incidents</h2>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                        Manage incident response engagements ({filtered.length} total)
                    </p>
                </div>
                <button
                    onClick={() => setIsModalOpen(true)}
                    className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
                >
                    <Plus size={18} />
                    New Incident
                </button>
            </div>

            {/* Phase Status Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 mb-6">
                {["DETECTION", "TRIAGE", "CONTAINMENT", "ERADICATION", "RECOVERY", "POST_INCIDENT", "CLOSED"].map((phase) => {
                    const count = phaseCounts[phase] || 0;
                    const isActive = phaseFilter === phase;
                    return (
                        <div
                            key={phase}
                            onClick={() => setPhaseFilter(isActive ? "" : phase)}
                            className={`rounded-xl p-3 text-center transition-all duration-200 cursor-pointer border-2 ${
                                isActive
                                    ? "bg-gray-800 text-white border-gray-800 shadow-lg dark:bg-gray-200 dark:text-gray-900 dark:border-gray-200"
                                    : "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:border-gray-400 dark:hover:border-gray-500"
                            }`}
                        >
                            <div className="text-xl font-bold mb-1">{count}</div>
                            <div className="text-xs font-medium">
                                {phase.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Search */}
            <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700 mb-6">
                <div className="flex flex-col sm:flex-row gap-4">
                    <div className="flex-1 relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search incidents..."
                            className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                        />
                    </div>
                    <button
                        onClick={() => { setSearch(""); setPhaseFilter(""); }}
                        className="flex items-center gap-2 px-3 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg transition-colors"
                    >
                        <Filter size={16} />
                        Clear
                    </button>
                </div>
            </div>

            {/* Table */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="min-w-full">
                        <thead className="bg-gray-50 dark:bg-gray-700">
                            <tr>
                                {[
                                    { key: "name", label: "Incident Name" },
                                    { key: "customer", label: "Customer" },
                                    { key: "classification", label: "Classification" },
                                    { key: "severity", label: "Severity" },
                                    { key: "phase", label: "Phase" },
                                    { key: "startDate", label: "Start Date" },
                                ].map(({ key, label }) => (
                                    <th
                                        key={key}
                                        onClick={() => toggleSort(key)}
                                        className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
                                    >
                                        <div className="flex items-center gap-1">
                                            {label}
                                            {caret(key)}
                                        </div>
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                            {filtered.map((engagement) => (
                                <tr key={engagement.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors cursor-pointer" onClick={() => navigate(`/incidents/${engagement.id}`)}>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-2">
                                            <AlertTriangle size={16} className="text-red-500 flex-shrink-0" />
                                            <div>
                                                <div className="font-medium text-gray-900 dark:text-gray-100">{engagement.name}</div>
                                                {engagement.description && (
                                                    <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">{engagement.description}</div>
                                                )}
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400">
                                        {engagement.customer}
                                    </td>
                                    <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400">
                                        {engagement.incident?.classification?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) || '-'}
                                    </td>
                                    <td className="px-6 py-4">
                                        {engagement.incident?.severity && (
                                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${severityColors[engagement.incident.severity] || ""}`}>
                                                {engagement.incident.severity}
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4">
                                        {engagement.incident?.phase && (
                                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${phaseColors[engagement.incident.phase] || ""}`}>
                                                {engagement.incident.phase.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400">
                                        {engagement.startDate ? new Date(engagement.startDate).toLocaleDateString() : "-"}
                                    </td>
                                </tr>
                            ))}
                            {filtered.length === 0 && (
                                <tr>
                                    <td colSpan={6} className="px-6 py-12 text-center text-gray-500 dark:text-gray-400">
                                        No incidents found. Create a new incident to get started.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <NewEngagementModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSave={handleSaveEngagement}
                customers={customers}
                initialData={{ type: "INCIDENT_RESPONSE", status: "ACTIVE" }}
            />
        </DashboardLayout>
    );
}

export default Incidents;
