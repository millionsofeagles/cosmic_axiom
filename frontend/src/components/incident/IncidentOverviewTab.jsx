import { useState } from "react";
import { Clock, Shield, AlertTriangle, Database, Bell } from "lucide-react";

const severityLabels = { P1: "Critical", P2: "High", P3: "Medium", P4: "Low" };

function IncidentOverviewTab({ incident, engagement, onUpdate }) {
    const [editing, setEditing] = useState(false);
    const [form, setForm] = useState({
        initialVector: incident.initialVector || "",
        threatActor: incident.threatActor || "",
        estimatedRecords: incident.estimatedRecords || "",
        affectedBusinessUnits: Array.isArray(incident.affectedBusinessUnits) ? incident.affectedBusinessUnits.join(", ") : "",
        dataTypesAtRisk: Array.isArray(incident.dataTypesAtRisk) ? incident.dataTypesAtRisk.join(", ") : "",
    });
    const token = localStorage.getItem("token");

    const handleSave = async () => {
        try {
            const res = await fetch(`${import.meta.env.VITE_SATELLITE_URL}/incident/${engagement.id}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    initialVector: form.initialVector || null,
                    threatActor: form.threatActor || null,
                    estimatedRecords: form.estimatedRecords ? parseInt(form.estimatedRecords) : null,
                    affectedBusinessUnits: form.affectedBusinessUnits ? form.affectedBusinessUnits.split(",").map(s => s.trim()).filter(Boolean) : [],
                    dataTypesAtRisk: form.dataTypesAtRisk ? form.dataTypesAtRisk.split(",").map(s => s.trim()).filter(Boolean) : [],
                }),
            });
            if (!res.ok) throw new Error("Failed to update");
            setEditing(false);
            onUpdate();
        } catch (err) {
            console.error("Error updating incident:", err);
        }
    };

    const phaseTimestamps = [
        { label: "Detected", value: incident.detectedAt },
        { label: "Contained", value: incident.containedAt },
        { label: "Eradicated", value: incident.eradicatedAt },
        { label: "Recovered", value: incident.recoveredAt },
        { label: "Closed", value: incident.closedAt },
    ];

    const inputClass = "w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 text-sm";

    return (
        <div className="space-y-6">
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                        <Shield size={16} className="text-indigo-500" />
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Classification & Severity</span>
                    </div>
                    <div className="text-lg font-bold text-gray-900 dark:text-gray-100">
                        {incident.classification?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </div>
                    <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                        {incident.severity} - {severityLabels[incident.severity]}
                    </div>
                </div>

                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                        <AlertTriangle size={16} className="text-red-500" />
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Detection</span>
                    </div>
                    <div className="text-sm text-gray-900 dark:text-gray-100">
                        <div><span className="text-gray-500 dark:text-gray-400">Method:</span> {incident.detectionMethod || "N/A"}</div>
                        <div><span className="text-gray-500 dark:text-gray-400">Reported by:</span> {incident.reportedBy || "N/A"}</div>
                        <div><span className="text-gray-500 dark:text-gray-400">Detected:</span> {incident.detectedAt ? new Date(incident.detectedAt).toLocaleString() : "N/A"}</div>
                    </div>
                </div>

                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                        <Database size={16} className="text-purple-500" />
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Quick Stats</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                        <div>
                            <span className="text-gray-500 dark:text-gray-400">IOCs:</span>{" "}
                            <span className="font-medium text-gray-900 dark:text-gray-100">{incident.indicators?.length || 0}</span>
                        </div>
                        <div>
                            <span className="text-gray-500 dark:text-gray-400">Systems:</span>{" "}
                            <span className="font-medium text-gray-900 dark:text-gray-100">{incident.affectedSystems?.length || 0}</span>
                        </div>
                        <div>
                            <span className="text-gray-500 dark:text-gray-400">Actions:</span>{" "}
                            <span className="font-medium text-gray-900 dark:text-gray-100">{incident.responseActions?.length || 0}</span>
                        </div>
                        <div>
                            <span className="text-gray-500 dark:text-gray-400">Evidence:</span>{" "}
                            <span className="font-medium text-gray-900 dark:text-gray-100">{incident.evidence?.length || 0}</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Phase Timeline */}
            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-3">
                    <Clock size={16} className="text-blue-500" />
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Phase Timestamps</span>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                    {phaseTimestamps.map(({ label, value }) => (
                        <div key={label}>
                            <div className="text-xs text-gray-500 dark:text-gray-400 uppercase">{label}</div>
                            <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                {value ? new Date(value).toLocaleString() : "-"}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Impact Details */}
            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                        <Bell size={16} className="text-orange-500" />
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Impact & Context</span>
                    </div>
                    <button
                        onClick={() => editing ? handleSave() : setEditing(true)}
                        className="text-sm text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                        {editing ? "Save" : "Edit"}
                    </button>
                </div>

                {editing ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Initial Attack Vector</label>
                            <input type="text" value={form.initialVector} onChange={(e) => setForm(p => ({ ...p, initialVector: e.target.value }))} className={inputClass} placeholder="e.g., Phishing email" />
                        </div>
                        <div>
                            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Threat Actor</label>
                            <input type="text" value={form.threatActor} onChange={(e) => setForm(p => ({ ...p, threatActor: e.target.value }))} className={inputClass} placeholder="e.g., APT29, Unknown" />
                        </div>
                        <div>
                            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Estimated Records at Risk</label>
                            <input type="number" value={form.estimatedRecords} onChange={(e) => setForm(p => ({ ...p, estimatedRecords: e.target.value }))} className={inputClass} />
                        </div>
                        <div>
                            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Affected Business Units (comma-separated)</label>
                            <input type="text" value={form.affectedBusinessUnits} onChange={(e) => setForm(p => ({ ...p, affectedBusinessUnits: e.target.value }))} className={inputClass} />
                        </div>
                        <div className="md:col-span-2">
                            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Data Types at Risk (comma-separated)</label>
                            <input type="text" value={form.dataTypesAtRisk} onChange={(e) => setForm(p => ({ ...p, dataTypesAtRisk: e.target.value }))} className={inputClass} placeholder="e.g., PII, PHI, Financial Records" />
                        </div>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div>
                            <span className="text-gray-500 dark:text-gray-400">Initial Vector:</span>{" "}
                            <span className="text-gray-900 dark:text-gray-100">{incident.initialVector || "Not identified"}</span>
                        </div>
                        <div>
                            <span className="text-gray-500 dark:text-gray-400">Threat Actor:</span>{" "}
                            <span className="text-gray-900 dark:text-gray-100">{incident.threatActor || "Unknown"}</span>
                        </div>
                        <div>
                            <span className="text-gray-500 dark:text-gray-400">Estimated Records:</span>{" "}
                            <span className="text-gray-900 dark:text-gray-100">{incident.estimatedRecords?.toLocaleString() || "N/A"}</span>
                        </div>
                        <div>
                            <span className="text-gray-500 dark:text-gray-400">Business Units:</span>{" "}
                            <span className="text-gray-900 dark:text-gray-100">
                                {Array.isArray(incident.affectedBusinessUnits) && incident.affectedBusinessUnits.length > 0
                                    ? incident.affectedBusinessUnits.join(", ")
                                    : "None identified"}
                            </span>
                        </div>
                        <div className="md:col-span-2">
                            <span className="text-gray-500 dark:text-gray-400">Data Types at Risk:</span>{" "}
                            <span className="text-gray-900 dark:text-gray-100">
                                {Array.isArray(incident.dataTypesAtRisk) && incident.dataTypesAtRisk.length > 0
                                    ? incident.dataTypesAtRisk.join(", ")
                                    : "None identified"}
                            </span>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default IncidentOverviewTab;
