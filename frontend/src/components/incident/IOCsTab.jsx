import { useState } from "react";
import { Plus, Edit2, Trash2, X, Check, Upload } from "lucide-react";

const iocTypeOptions = [
    { value: "IP_ADDRESS", label: "IP Address" },
    { value: "DOMAIN", label: "Domain" },
    { value: "URL", label: "URL" },
    { value: "FILE_HASH_MD5", label: "File Hash (MD5)" },
    { value: "FILE_HASH_SHA1", label: "File Hash (SHA1)" },
    { value: "FILE_HASH_SHA256", label: "File Hash (SHA256)" },
    { value: "EMAIL_ADDRESS", label: "Email Address" },
    { value: "FILENAME", label: "Filename" },
    { value: "REGISTRY_KEY", label: "Registry Key" },
    { value: "MUTEX", label: "Mutex" },
    { value: "USER_AGENT", label: "User Agent" },
    { value: "CERTIFICATE", label: "Certificate" },
    { value: "OTHER", label: "Other" },
];

const confidenceColors = {
    HIGH: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300",
    MEDIUM: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300",
    LOW: "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300",
};

const statusColors = {
    ACTIVE: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300",
    MITIGATED: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300",
    FALSE_POSITIVE: "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300",
};

const emptyForm = { type: "IP_ADDRESS", value: "", description: "", source: "", confidence: "MEDIUM", status: "ACTIVE", mitreTactic: "", mitreTechnique: "" };

function IOCsTab({ incident, onUpdate }) {
    const [showForm, setShowForm] = useState(false);
    const [showBulk, setShowBulk] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [bulkText, setBulkText] = useState("");
    const [bulkType, setBulkType] = useState("IP_ADDRESS");
    const token = localStorage.getItem("token");
    const iocs = incident.indicators || [];

    const inputClass = "w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 text-sm";

    const handleSave = async () => {
        if (!form.type || !form.value) return;
        try {
            const url = editingId
                ? `${import.meta.env.VITE_SATELLITE_URL}/ioc/${editingId}`
                : `${import.meta.env.VITE_SATELLITE_URL}/ioc`;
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
            console.error("Error saving IOC:", err);
        }
    };

    const handleBulkImport = async () => {
        const values = bulkText.split("\n").map(v => v.trim()).filter(Boolean);
        if (values.length === 0) return;
        try {
            const res = await fetch(`${import.meta.env.VITE_SATELLITE_URL}/ioc/bulk`, {
                method: "POST",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                body: JSON.stringify({
                    incidentId: incident.id,
                    iocs: values.map(value => ({ type: bulkType, value })),
                }),
            });
            if (!res.ok) throw new Error("Failed to bulk import");
            setShowBulk(false);
            setBulkText("");
            onUpdate();
        } catch (err) {
            console.error("Error bulk importing IOCs:", err);
        }
    };

    const handleStatusToggle = async (ioc, newStatus) => {
        try {
            await fetch(`${import.meta.env.VITE_SATELLITE_URL}/ioc/${ioc.id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                body: JSON.stringify({ status: newStatus }),
            });
            onUpdate();
        } catch (err) {
            console.error("Error updating IOC status:", err);
        }
    };

    const handleDelete = async (id) => {
        if (!confirm("Delete this IOC?")) return;
        try {
            await fetch(`${import.meta.env.VITE_SATELLITE_URL}/ioc/${id}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` },
            });
            onUpdate();
        } catch (err) {
            console.error("Error deleting IOC:", err);
        }
    };

    const handleEdit = (ioc) => {
        setForm({
            type: ioc.type,
            value: ioc.value,
            description: ioc.description || "",
            source: ioc.source || "",
            confidence: ioc.confidence,
            status: ioc.status,
            mitreTactic: ioc.mitreTactic || "",
            mitreTechnique: ioc.mitreTechnique || "",
        });
        setEditingId(ioc.id);
        setShowForm(true);
        setShowBulk(false);
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">
                    Indicators of Compromise ({iocs.length})
                </h3>
                <div className="flex gap-2">
                    <button
                        onClick={() => { setShowBulk(true); setShowForm(false); }}
                        className="flex items-center gap-1 px-3 py-1.5 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 text-sm rounded-lg"
                    >
                        <Upload size={14} />
                        Bulk Import
                    </button>
                    <button
                        onClick={() => { setShowForm(true); setEditingId(null); setForm(emptyForm); setShowBulk(false); }}
                        className="flex items-center gap-1 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg"
                    >
                        <Plus size={14} />
                        Add IOC
                    </button>
                </div>
            </div>

            {/* Bulk Import */}
            {showBulk && (
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 mb-4 border border-gray-200 dark:border-gray-600">
                    <div className="mb-3">
                        <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">IOC Type</label>
                        <select value={bulkType} onChange={(e) => setBulkType(e.target.value)} className={inputClass}>
                            {iocTypeOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                        </select>
                    </div>
                    <div className="mb-3">
                        <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Values (one per line)</label>
                        <textarea value={bulkText} onChange={(e) => setBulkText(e.target.value)} className={inputClass} rows="5" placeholder="192.168.1.1&#10;10.0.0.5&#10;172.16.0.1" />
                    </div>
                    <div className="flex gap-2">
                        <button onClick={handleBulkImport} className="flex items-center gap-1 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white text-sm rounded-lg"><Check size={14} />Import</button>
                        <button onClick={() => setShowBulk(false)} className="flex items-center gap-1 px-3 py-1.5 bg-gray-300 dark:bg-gray-600 text-gray-800 dark:text-white text-sm rounded-lg"><X size={14} />Cancel</button>
                    </div>
                </div>
            )}

            {/* Add/Edit Form */}
            {showForm && (
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 mb-4 border border-gray-200 dark:border-gray-600">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
                        <div>
                            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Type *</label>
                            <select value={form.type} onChange={(e) => setForm(p => ({ ...p, type: e.target.value }))} className={inputClass}>
                                {iocTypeOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Value *</label>
                            <input type="text" value={form.value} onChange={(e) => setForm(p => ({ ...p, value: e.target.value }))} className={inputClass} />
                        </div>
                        <div>
                            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Source</label>
                            <input type="text" value={form.source} onChange={(e) => setForm(p => ({ ...p, source: e.target.value }))} className={inputClass} placeholder="e.g., Threat Intel Feed" />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
                        <div>
                            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Confidence</label>
                            <select value={form.confidence} onChange={(e) => setForm(p => ({ ...p, confidence: e.target.value }))} className={inputClass}>
                                <option value="HIGH">High</option>
                                <option value="MEDIUM">Medium</option>
                                <option value="LOW">Low</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">MITRE Tactic</label>
                            <input type="text" value={form.mitreTactic} onChange={(e) => setForm(p => ({ ...p, mitreTactic: e.target.value }))} className={inputClass} placeholder="e.g., TA0001" />
                        </div>
                        <div>
                            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">MITRE Technique</label>
                            <input type="text" value={form.mitreTechnique} onChange={(e) => setForm(p => ({ ...p, mitreTechnique: e.target.value }))} className={inputClass} placeholder="e.g., T1566.001" />
                        </div>
                    </div>
                    <div className="mb-3">
                        <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Description</label>
                        <textarea value={form.description} onChange={(e) => setForm(p => ({ ...p, description: e.target.value }))} className={inputClass} rows="2" />
                    </div>
                    <div className="flex gap-2">
                        <button onClick={handleSave} className="flex items-center gap-1 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white text-sm rounded-lg"><Check size={14} />Save</button>
                        <button onClick={() => { setShowForm(false); setEditingId(null); }} className="flex items-center gap-1 px-3 py-1.5 bg-gray-300 dark:bg-gray-600 text-gray-800 dark:text-white text-sm rounded-lg"><X size={14} />Cancel</button>
                    </div>
                </div>
            )}

            {/* IOC Table */}
            <div className="overflow-x-auto">
                <table className="min-w-full">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                        <tr>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Type</th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Value</th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Confidence</th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Status</th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">MITRE</th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                        {iocs.map((ioc) => (
                            <tr key={ioc.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                <td className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400">
                                    {ioc.type.replace(/_/g, ' ')}
                                </td>
                                <td className="px-4 py-2 text-sm font-mono text-gray-900 dark:text-gray-100 break-all max-w-xs">
                                    {ioc.value}
                                </td>
                                <td className="px-4 py-2">
                                    <span className={`inline-flex px-2 py-0.5 text-xs font-semibold rounded-full ${confidenceColors[ioc.confidence]}`}>
                                        {ioc.confidence}
                                    </span>
                                </td>
                                <td className="px-4 py-2">
                                    <select
                                        value={ioc.status}
                                        onChange={(e) => handleStatusToggle(ioc, e.target.value)}
                                        className="text-xs p-1 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                                    >
                                        <option value="ACTIVE">Active</option>
                                        <option value="MITIGATED">Mitigated</option>
                                        <option value="FALSE_POSITIVE">False Positive</option>
                                    </select>
                                </td>
                                <td className="px-4 py-2 text-xs text-gray-500 dark:text-gray-400">
                                    {ioc.mitreTactic && <div>{ioc.mitreTactic}</div>}
                                    {ioc.mitreTechnique && <div>{ioc.mitreTechnique}</div>}
                                </td>
                                <td className="px-4 py-2">
                                    <div className="flex gap-1">
                                        <button onClick={() => handleEdit(ioc)} className="p-1 text-gray-400 hover:text-indigo-600"><Edit2 size={14} /></button>
                                        <button onClick={() => handleDelete(ioc.id)} className="p-1 text-gray-400 hover:text-red-600"><Trash2 size={14} /></button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {iocs.length === 0 && (
                    <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                        No IOCs recorded. Add indicators to track threat artifacts.
                    </div>
                )}
            </div>
        </div>
    );
}

export default IOCsTab;
