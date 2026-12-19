import { useState } from "react";
import { Plus, Edit2, Trash2, X, Check, Link as LinkIcon } from "lucide-react";

const evidenceTypeOptions = [
    { value: "DISK_IMAGE", label: "Disk Image" },
    { value: "MEMORY_DUMP", label: "Memory Dump" },
    { value: "LOG_FILE", label: "Log File" },
    { value: "NETWORK_CAPTURE", label: "Network Capture" },
    { value: "MALWARE_SAMPLE", label: "Malware Sample" },
    { value: "SCREENSHOT", label: "Screenshot" },
    { value: "EMAIL", label: "Email" },
    { value: "DOCUMENT", label: "Document" },
    { value: "OTHER", label: "Other" },
];

const emptyForm = { type: "LOG_FILE", name: "", description: "", collectedAt: "", collectedBy: "", storageLocation: "", hash: "", notes: "" };

function EvidenceTab({ incident, onUpdate }) {
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [expandedChain, setExpandedChain] = useState(null);
    const [chainEntry, setChainEntry] = useState({ action: "", handler: "", location: "" });
    const token = localStorage.getItem("token");
    const evidence = incident.evidence || [];

    const inputClass = "w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 text-sm";

    const handleSave = async () => {
        if (!form.type || !form.name) return;
        try {
            const url = editingId
                ? `${import.meta.env.VITE_SATELLITE_URL}/evidence/${editingId}`
                : `${import.meta.env.VITE_SATELLITE_URL}/evidence`;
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
            console.error("Error saving evidence:", err);
        }
    };

    const handleAddChainEntry = async (evidenceId) => {
        if (!chainEntry.action || !chainEntry.handler) return;
        try {
            const res = await fetch(`${import.meta.env.VITE_SATELLITE_URL}/evidence/${evidenceId}/chain-of-custody`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                body: JSON.stringify({ entry: chainEntry }),
            });
            if (!res.ok) throw new Error("Failed to add chain entry");
            setChainEntry({ action: "", handler: "", location: "" });
            onUpdate();
        } catch (err) {
            console.error("Error adding chain of custody entry:", err);
        }
    };

    const handleEdit = (ev) => {
        setForm({
            type: ev.type,
            name: ev.name,
            description: ev.description || "",
            collectedAt: ev.collectedAt ? new Date(ev.collectedAt).toISOString().slice(0, 16) : "",
            collectedBy: ev.collectedBy || "",
            storageLocation: ev.storageLocation || "",
            hash: ev.hash || "",
            notes: ev.notes || "",
        });
        setEditingId(ev.id);
        setShowForm(true);
    };

    const handleDelete = async (id) => {
        if (!confirm("Delete this evidence record?")) return;
        try {
            await fetch(`${import.meta.env.VITE_SATELLITE_URL}/evidence/${id}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` },
            });
            onUpdate();
        } catch (err) {
            console.error("Error deleting evidence:", err);
        }
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">
                    Evidence ({evidence.length})
                </h3>
                <button
                    onClick={() => { setShowForm(true); setEditingId(null); setForm(emptyForm); }}
                    className="flex items-center gap-1 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg"
                >
                    <Plus size={14} />
                    Add Evidence
                </button>
            </div>

            {showForm && (
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 mb-4 border border-gray-200 dark:border-gray-600">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
                        <div>
                            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Type *</label>
                            <select value={form.type} onChange={(e) => setForm(p => ({ ...p, type: e.target.value }))} className={inputClass}>
                                {evidenceTypeOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Name *</label>
                            <input type="text" value={form.name} onChange={(e) => setForm(p => ({ ...p, name: e.target.value }))} className={inputClass} placeholder="Evidence identifier" />
                        </div>
                        <div>
                            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Collected At</label>
                            <input type="datetime-local" value={form.collectedAt} onChange={(e) => setForm(p => ({ ...p, collectedAt: e.target.value }))} className={inputClass} />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
                        <div>
                            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Collected By</label>
                            <input type="text" value={form.collectedBy} onChange={(e) => setForm(p => ({ ...p, collectedBy: e.target.value }))} className={inputClass} />
                        </div>
                        <div>
                            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Storage Location</label>
                            <input type="text" value={form.storageLocation} onChange={(e) => setForm(p => ({ ...p, storageLocation: e.target.value }))} className={inputClass} placeholder="e.g., Evidence Locker A, S3 bucket" />
                        </div>
                        <div>
                            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">SHA-256 Hash</label>
                            <input type="text" value={form.hash} onChange={(e) => setForm(p => ({ ...p, hash: e.target.value }))} className={`${inputClass} font-mono text-xs`} placeholder="File hash for integrity" />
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

            {/* Evidence Cards */}
            <div className="space-y-3">
                {evidence.map((ev) => {
                    const chain = Array.isArray(ev.chainOfCustody) ? ev.chainOfCustody : [];
                    return (
                        <div key={ev.id} className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 border border-gray-200 dark:border-gray-600">
                            <div className="flex justify-between items-start">
                                <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="text-xs px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-300 font-medium">
                                            {ev.type.replace(/_/g, ' ')}
                                        </span>
                                        <span className="font-medium text-gray-900 dark:text-gray-100">{ev.name}</span>
                                    </div>
                                    {ev.description && <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">{ev.description}</div>}
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs text-gray-500 dark:text-gray-400">
                                        <div><span className="font-medium">Collected:</span> {ev.collectedAt ? new Date(ev.collectedAt).toLocaleString() : "N/A"}</div>
                                        <div><span className="font-medium">By:</span> {ev.collectedBy || "N/A"}</div>
                                        <div><span className="font-medium">Location:</span> {ev.storageLocation || "N/A"}</div>
                                        {ev.hash && <div className="font-mono break-all"><span className="font-medium font-sans">Hash:</span> {ev.hash.substring(0, 16)}...</div>}
                                    </div>
                                </div>
                                <div className="flex gap-1 ml-2">
                                    <button onClick={() => setExpandedChain(expandedChain === ev.id ? null : ev.id)} className="p-1 text-gray-400 hover:text-purple-600" title="Chain of Custody"><LinkIcon size={14} /></button>
                                    <button onClick={() => handleEdit(ev)} className="p-1 text-gray-400 hover:text-indigo-600"><Edit2 size={14} /></button>
                                    <button onClick={() => handleDelete(ev.id)} className="p-1 text-gray-400 hover:text-red-600"><Trash2 size={14} /></button>
                                </div>
                            </div>

                            {/* Chain of Custody */}
                            {expandedChain === ev.id && (
                                <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-600">
                                    <div className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">Chain of Custody</div>
                                    {chain.length > 0 ? (
                                        <div className="space-y-1 mb-3">
                                            {chain.map((entry, idx) => (
                                                <div key={idx} className="flex gap-3 text-xs text-gray-600 dark:text-gray-400 bg-white dark:bg-gray-800 p-2 rounded">
                                                    <span className="text-gray-400">{entry.timestamp ? new Date(entry.timestamp).toLocaleString() : "-"}</span>
                                                    <span className="font-medium">{entry.handler}</span>
                                                    <span>{entry.action}</span>
                                                    {entry.location && <span className="text-gray-400">@ {entry.location}</span>}
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="text-xs text-gray-400 mb-3">No chain entries yet.</div>
                                    )}
                                    <div className="flex gap-2">
                                        <input type="text" value={chainEntry.handler} onChange={(e) => setChainEntry(p => ({ ...p, handler: e.target.value }))} placeholder="Handler" className="flex-1 p-1.5 text-xs rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" />
                                        <input type="text" value={chainEntry.action} onChange={(e) => setChainEntry(p => ({ ...p, action: e.target.value }))} placeholder="Action (e.g., Transferred)" className="flex-1 p-1.5 text-xs rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" />
                                        <input type="text" value={chainEntry.location} onChange={(e) => setChainEntry(p => ({ ...p, location: e.target.value }))} placeholder="Location" className="flex-1 p-1.5 text-xs rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" />
                                        <button onClick={() => handleAddChainEntry(ev.id)} className="px-2 py-1 bg-purple-600 hover:bg-purple-700 text-white text-xs rounded"><Plus size={12} /></button>
                                    </div>
                                </div>
                            )}
                        </div>
                    );
                })}
                {evidence.length === 0 && (
                    <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                        No evidence recorded. Add evidence to maintain a proper chain of custody.
                    </div>
                )}
            </div>
        </div>
    );
}

export default EvidenceTab;
