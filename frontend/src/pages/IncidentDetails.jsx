import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { AlertTriangle, ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";
import DashboardLayout from "../layouts/DashboardLayout";
import IncidentOverviewTab from "../components/incident/IncidentOverviewTab";
import TimelineTab from "../components/incident/TimelineTab";
import IOCsTab from "../components/incident/IOCsTab";
import AffectedSystemsTab from "../components/incident/AffectedSystemsTab";
import ResponseActionsTab from "../components/incident/ResponseActionsTab";
import EvidenceTab from "../components/incident/EvidenceTab";

const phaseOrder = ["DETECTION", "TRIAGE", "CONTAINMENT", "ERADICATION", "RECOVERY", "POST_INCIDENT", "CLOSED"];

const phaseColors = {
    DETECTION: "bg-yellow-500",
    TRIAGE: "bg-orange-500",
    CONTAINMENT: "bg-red-500",
    ERADICATION: "bg-purple-500",
    RECOVERY: "bg-blue-500",
    POST_INCIDENT: "bg-indigo-500",
    CLOSED: "bg-green-500",
};

const severityColors = {
    P1: "bg-red-100 text-red-800 border-red-300 dark:bg-red-900 dark:text-red-300 dark:border-red-700",
    P2: "bg-orange-100 text-orange-800 border-orange-300 dark:bg-orange-900 dark:text-orange-300 dark:border-orange-700",
    P3: "bg-yellow-100 text-yellow-800 border-yellow-300 dark:bg-yellow-900 dark:text-yellow-300 dark:border-yellow-700",
    P4: "bg-gray-100 text-gray-800 border-gray-300 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600",
};

const tabs = [
    { id: "overview", label: "Overview" },
    { id: "timeline", label: "Timeline" },
    { id: "iocs", label: "IOCs" },
    { id: "systems", label: "Systems" },
    { id: "actions", label: "Actions" },
    { id: "evidence", label: "Evidence" },
];

function IncidentDetails() {
    const { engagementId } = useParams();
    const navigate = useNavigate();
    const [engagement, setEngagement] = useState(null);
    const [incident, setIncident] = useState(null);
    const [activeTab, setActiveTab] = useState("overview");
    const [loading, setLoading] = useState(true);
    const token = localStorage.getItem("token");

    const fetchData = async () => {
        try {
            const res = await fetch(`${import.meta.env.VITE_SATELLITE_URL}/engagement/${engagementId}`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            if (!res.ok) throw new Error("Failed to fetch engagement");
            const data = await res.json();
            setEngagement(data);
            setIncident(data.incident);
        } catch (err) {
            console.error("Error fetching incident:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [engagementId]);

    const handlePhaseTransition = async (newPhase) => {
        try {
            const res = await fetch(`${import.meta.env.VITE_SATELLITE_URL}/incident/${engagementId}/phase`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ phase: newPhase }),
            });
            if (!res.ok) throw new Error("Failed to update phase");
            const updated = await res.json();
            setIncident(prev => ({ ...prev, ...updated }));
        } catch (err) {
            console.error("Error updating phase:", err);
        }
    };

    if (loading) {
        return (
            <DashboardLayout>
                <div className="flex items-center justify-center h-64">
                    <div className="text-gray-500 dark:text-gray-400">Loading incident...</div>
                </div>
            </DashboardLayout>
        );
    }

    if (!engagement || !incident) {
        return (
            <DashboardLayout>
                <div className="flex items-center justify-center h-64">
                    <div className="text-gray-500 dark:text-gray-400">Incident not found.</div>
                </div>
            </DashboardLayout>
        );
    }

    // Use activePhases from incident if available, otherwise fall back to full phaseOrder
    const activePhaseOrder = incident.activePhases
        ? phaseOrder.filter((p) => incident.activePhases.includes(p))
        : phaseOrder;
    const currentPhaseIndex = activePhaseOrder.indexOf(incident.phase);
    const nextPhase = currentPhaseIndex < activePhaseOrder.length - 1 ? activePhaseOrder[currentPhaseIndex + 1] : null;
    const prevPhase = currentPhaseIndex > 0 ? activePhaseOrder[currentPhaseIndex - 1] : null;

    return (
        <DashboardLayout>
            {/* Back Button + Header */}
            <div className="mb-6">
                <button
                    onClick={() => navigate("/incidents")}
                    className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 mb-4"
                >
                    <ArrowLeft size={16} />
                    Back to Incidents
                </button>

                <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                    <div className="flex items-center gap-3">
                        <AlertTriangle size={28} className="text-red-500" />
                        <div>
                            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">{engagement.name}</h2>
                            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                {engagement.customerName || engagement.customer?.name} &middot; Started {engagement.startDate ? new Date(engagement.startDate).toLocaleDateString() : "N/A"}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        {/* Classification Badge */}
                        <span className="inline-flex px-3 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600">
                            {incident.classification?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                        </span>

                        {/* Severity Badge */}
                        <span className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full border ${severityColors[incident.severity] || ""}`}>
                            {incident.severity}
                        </span>

                        {/* Phase Transitions */}
                        <div className="flex items-center gap-2">
                            {prevPhase && (
                                <button
                                    onClick={() => handlePhaseTransition(prevPhase)}
                                    className="flex items-center gap-1 px-3 py-1 bg-gray-500 hover:bg-gray-600 text-white text-sm font-medium rounded-lg transition-colors"
                                >
                                    <ChevronLeft size={14} />
                                    Back to {prevPhase.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                                </button>
                            )}
                            {nextPhase && (
                                <button
                                    onClick={() => handlePhaseTransition(nextPhase)}
                                    className="flex items-center gap-1 px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition-colors"
                                >
                                    Advance to {nextPhase.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                                    <ChevronRight size={14} />
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Phase Progress Bar */}
            <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700 mb-6">
                <div className="flex items-center gap-1">
                    {activePhaseOrder.map((phase, idx) => {
                        const isCompleted = idx < currentPhaseIndex;
                        const isCurrent = idx === currentPhaseIndex;
                        return (
                            <div key={phase} className="flex-1 flex flex-col items-center">
                                <div className={`w-full h-2 rounded-full ${
                                    isCompleted ? "bg-green-500" :
                                    isCurrent ? phaseColors[phase] :
                                    "bg-gray-200 dark:bg-gray-600"
                                }`} />
                                <span className={`text-xs mt-1 ${
                                    isCurrent ? "font-bold text-gray-900 dark:text-gray-100" :
                                    isCompleted ? "text-green-600 dark:text-green-400" :
                                    "text-gray-400 dark:text-gray-500"
                                }`}>
                                    {phase.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                                </span>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Tabs */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
                <div className="border-b border-gray-200 dark:border-gray-700">
                    <nav className="flex -mb-px overflow-x-auto">
                        {tabs.map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                                    activeTab === tab.id
                                        ? "border-indigo-500 text-indigo-600 dark:text-indigo-400"
                                        : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300"
                                }`}
                            >
                                {tab.label}
                                {tab.id === "iocs" && incident.indicators?.length > 0 && (
                                    <span className="ml-1.5 inline-flex items-center justify-center px-1.5 py-0.5 text-xs font-bold rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300">
                                        {incident.indicators.length}
                                    </span>
                                )}
                                {tab.id === "systems" && incident.affectedSystems?.length > 0 && (
                                    <span className="ml-1.5 inline-flex items-center justify-center px-1.5 py-0.5 text-xs font-bold rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300">
                                        {incident.affectedSystems.length}
                                    </span>
                                )}
                                {tab.id === "actions" && incident.responseActions?.length > 0 && (
                                    <span className="ml-1.5 inline-flex items-center justify-center px-1.5 py-0.5 text-xs font-bold rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300">
                                        {incident.responseActions.length}
                                    </span>
                                )}
                            </button>
                        ))}
                    </nav>
                </div>

                <div className="p-6">
                    {activeTab === "overview" && <IncidentOverviewTab incident={incident} engagement={engagement} onUpdate={fetchData} />}
                    {activeTab === "timeline" && <TimelineTab incident={incident} onUpdate={fetchData} />}
                    {activeTab === "iocs" && <IOCsTab incident={incident} onUpdate={fetchData} />}
                    {activeTab === "systems" && <AffectedSystemsTab incident={incident} onUpdate={fetchData} />}
                    {activeTab === "actions" && <ResponseActionsTab incident={incident} onUpdate={fetchData} />}
                    {activeTab === "evidence" && <EvidenceTab incident={incident} onUpdate={fetchData} />}
                </div>
            </div>
        </DashboardLayout>
    );
}

export default IncidentDetails;
