import { useState } from "react";
import { Plus, Edit2, Trash2, X, Check } from "lucide-react";

const impactTypeOptions = [
    { value: "COMPROMISED", label: "Compromised" },
    { value: "ACCESSED", label: "Accessed" },
    { value: "DATA_EXFILTRATED", label: "Data Exfiltrated" },
    { value: "ENCRYPTED", label: "Encrypted" },
    { value: "DESTROYED", label: "Destroyed" },
    { value: "DISRUPTED", label: "Disrupted" },
    { value: "UNKNOWN", label: "Unknown" },
];

const containmentOptions = [
    { value: "NOT_CONTAINED", label: "Not Contained" },
    { value: "ISOLATED", label: "Isolated" },
    { value: "PARTIALLY_CONTAINED", label: "Partially Contained" },
    { value: "FULLY_CONTAINED", label: "Fully Contained" },
    { value: "REINTEGRATED", label: "Reintegrated" },
];

const recoveryOptions = [
    { value: "NOT_STARTED", label: "Not Started" },
    { value: "IN_PROGRESS", label: "In Progress" },
    { value: "RESTORED", label: "Restored" },
    { value: "VERIFIED", label: "Verified" },
    { value: "DECOMMISSIONED", label: "Decommissioned" },
];

const containmentColors = {
    NOT_CONTAINED: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300",
    ISOLATED: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300",
    PARTIALLY_CONTAINED: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300",
    FULLY_CONTAINED: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300",
    REINTEGRATED: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300",
};

const emptyForm = { identifier: "", systemType: "", impactType: "UNKNOWN", containmentStatus: "NOT_CONTAINED", recoveryStatus: "NOT_STARTED", evidenceCollected: false, forensicImage: false, notes: "" };

function AffectedSystemsTab({ incident, onUpdate }) {
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const token = localStorage.getItem("token");
    const systems = incident.affectedSystems || [];

    const inputClass = "w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 text-sm";

    const handleSave = async () => {
        if (!form.identifier) return;
        try {
            const url = editingId
                ? `${import.meta.env.VITE_SATELLITE_URL}/affected-system/${editingId}`
                : `${import.meta.env.VITE_SATELLITE_URL}/affected-system`;
            const res = await fetch(url, {
                method: editingId ? "PUT" : "POST",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                body: JSON.stringify({ ...form, incidentId: incident.id }),
            });
            if (!res.ok) throw new Error("Failed to save");
            setShowForm(false);
            setEditingId(null);
            setForm(emptyForm);
            onUpdate();
        } catch (err) {
            console.error("Error saving affected system:", err);
        }
    };

    const handleEdit = (sys) => {
        setForm({
            identifier: sys.identifier,
            systemType: sys.systemType || "",
            impactType: sys.impactType,
            containmentStatus: sys.containmentStatus,
            recoveryStatus: sys.recoveryStatus,
            evidenceCollected: sys.evidenceCollected,
            forensicImage: sys.forensicImage,
            notes: sys.notes || "",
        });
        setEditingId(sys.id);
        setShowForm(true);
    };

    const handleQuickUpdate = async (id, field, value) => {
        try {
            await fetch(`${import.meta.env.VITE_SATELLITE_URL}/affected-system/${id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                body: JSON.stringify({ [field]: value }),
            });
            onUpdate();
        } catch (err) {
            console.error("Error updating system:", err);
        }
    };

    const handleDelete = async (id) => {
        if (!confirm("Delete this affected system?")) return;
        try {
            await fetch(`${import.meta.env.VITE_SATELLITE_URL}/affected-system/${id}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` },
            });
            onUpdate();
        } catch (err) {
            console.error("Error deleting system:", err);
        }
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">
                    Affected Systems ({systems.length})
                </h3>
                <button
                    onClick={() => { setShowForm(true); setEditingId(null); setForm(emptyForm); }}
                    className="flex items-center gap-1 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg"
                >
                    <Plus size={14} />
                    Add System
                </button>
            </div>

            {showForm && (
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 mb-4 border border-gray-200 dark:border-gray-600">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
                        <div>
                            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Hostname/IP *</label>
                            <input type="text" value={form.identifier} onChange={(e) => setForm(p => ({ ...p, identifier: e.target.value }))} className={inputClass} placeholder="e.g., DC01 or 10.0.0.5" />
                        </div>
                        <div>
                            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">System Type</label>
                            <input type="text" value={form.systemType} onChange={(e) => setForm(p => ({ ...p, systemType: e.target.value }))} className={inputClass} placeholder="e.g., Domain Controller, Workstation" />
                        </div>
                        <div>
                            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Impact Type</label>
                            <select value={form.impactType} onChange={(e) => setForm(p => ({ ...p, impactType: e.target.value }))} className={inputClass}>
                                {impactTypeOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                            </select>
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                        <div>
                            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Containment Status</label>
                            <select value={form.containmentStatus} onChange={(e) => setForm(p => ({ ...p, containmentStatus: e.target.value }))} className={inputClass}>
                                {containmentOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Recovery Status</label>
                            <select value={form.recoveryStatus} onChange={(e) => setForm(p => ({ ...p, recoveryStatus: e.target.value }))} className={inputClass}>
                                {recoveryOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                            </select>
                        </div>
                    </div>
                    <div className="flex gap-4 mb-3">
                        <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                            <input type="checkbox" checked={form.evidenceCollected} onChange={(e) => setForm(p => ({ ...p, evidenceCollected: e.target.checked }))} className="rounded border-gray-300" />
                            Evidence Collected
                        </label>
                        <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                            <input type="checkbox" checked={form.forensicImage} onChange={(e) => setForm(p => ({ ...p, forensicImage: e.target.checked }))} className="rounded border-gray-300" />
                            Forensic Image
                        </label>
                    </div>
                    <div className="mb-3">
                        <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Notes</label>
                        <textarea value={form.notes} onChange={(e) => setForm(p => ({ ...p, notes: e.target.value }))} className={inputClass} rows="2" />
                    </div>
                    <div className="flex gap-2">
                        <button onClick={handleSave} className="flex items-center gap-1 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white text-sm rounded-lg"><Check size={14} />Save</button>
                        <button onClick={() => { setShowForm(false); setEditingId(null); }} className="flex items-center gap-1 px-3 py-1.5 bg-gray-300 dark:bg-gray-600 text-gray-800 dark:text-white text-sm rounded-lg"><X size={14} />Cancel</button>
                    </div>
                </div>
            )}

            {/* Systems Table */}
            <div className="overflow-x-auto">
                <table className="min-w-full">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                        <tr>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">System</th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Type</th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Impact</th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Containment</th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Recovery</th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Evidence</th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                        {systems.map((sys) => (
                            <tr key={sys.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                <td className="px-4 py-2">
                                    <div className="font-medium text-sm text-gray-900 dark:text-gray-100">{sys.identifier}</div>
                                </td>
                                <td className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400">{sys.systemType || "-"}</td>
                                <td className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400">
                                    {sys.impactType?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                                </td>
                                <td className="px-4 py-2">
                                    <select
                                        value={sys.containmentStatus}
                                        onChange={(e) => handleQuickUpdate(sys.id, "containmentStatus", e.target.value)}
                                        className={`text-xs p-1 rounded-full font-semibold border-0 ${containmentColors[sys.containmentStatus]}`}
                                    >
                                        {containmentOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                                    </select>
                                </td>
                                <td className="px-4 py-2">
                                    <select
                                        value={sys.recoveryStatus}
                                        onChange={(e) => handleQuickUpdate(sys.id, "recoveryStatus", e.target.value)}
                                        className="text-xs p-1 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                                    >
                                        {recoveryOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                                    </select>
                                </td>
                                <td className="px-4 py-2">
                                    <div className="flex gap-2">
                                        <label className="flex items-center gap-1 text-xs text-gray-600 dark:text-gray-400">
                                            <input type="checkbox" checked={sys.evidenceCollected} onChange={(e) => handleQuickUpdate(sys.id, "evidenceCollected", e.target.checked)} className="rounded border-gray-300" />
                                            Logs
                                        </label>
                                        <label className="flex items-center gap-1 text-xs text-gray-600 dark:text-gray-400">
                                            <input type="checkbox" checked={sys.forensicImage} onChange={(e) => handleQuickUpdate(sys.id, "forensicImage", e.target.checked)} className="rounded border-gray-300" />
                                            Image
                                        </label>
                                    </div>
                                </td>
                                <td className="px-4 py-2">
                                    <div className="flex gap-1">
                                        <button onClick={() => handleEdit(sys)} className="p-1 text-gray-400 hover:text-indigo-600"><Edit2 size={14} /></button>
                                        <button onClick={() => handleDelete(sys.id)} className="p-1 text-gray-400 hover:text-red-600"><Trash2 size={14} /></button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {systems.length === 0 && (
                    <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                        No affected systems recorded. Add systems to track containment and recovery.
                    </div>
                )}
            </div>
        </div>
    );
}

export default AffectedSystemsTab;
