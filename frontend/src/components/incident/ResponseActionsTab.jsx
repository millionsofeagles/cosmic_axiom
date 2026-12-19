import { useState } from "react";
import { Plus, Edit2, Trash2, X, Check, ChevronRight } from "lucide-react";

const actionTypeOptions = [
    { value: "ISOLATE", label: "Isolate" },
    { value: "BLOCK_IP", label: "Block IP" },
    { value: "BLOCK_DOMAIN", label: "Block Domain" },
    { value: "DISABLE_ACCOUNT", label: "Disable Account" },
    { value: "RESET_CREDENTIALS", label: "Reset Credentials" },
    { value: "PATCH", label: "Patch" },
    { value: "RESTORE", label: "Restore" },
    { value: "REBUILD", label: "Rebuild" },
    { value: "MONITOR", label: "Monitor" },
    { value: "NOTIFY", label: "Notify" },
    { value: "FORENSIC_COLLECTION", label: "Forensic Collection" },
    { value: "OTHER", label: "Other" },
];

const priorityColors = {
    CRITICAL: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300",
    HIGH: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300",
    MEDIUM: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300",
    LOW: "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300",
};

const statusColors = {
    PLANNED: "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300",
    IN_PROGRESS: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300",
    COMPLETED: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300",
    VERIFIED: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-300",
    CANCELED: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300",
};

const statusFlow = {
    PLANNED: "IN_PROGRESS",
    IN_PROGRESS: "COMPLETED",
    COMPLETED: "VERIFIED",
};

const emptyForm = { actionType: "ISOLATE", title: "", description: "", target: "", assignedTo: "", priority: "MEDIUM", notes: "" };

function ResponseActionsTab({ incident, onUpdate }) {
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const token = localStorage.getItem("token");
    const actions = incident.responseActions || [];

    const inputClass = "w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 text-sm";

    const handleSave = async () => {
        if (!form.actionType || !form.title) return;
        try {
            const url = editingId
                ? `${import.meta.env.VITE_SATELLITE_URL}/response-action/${editingId}`
                : `${import.meta.env.VITE_SATELLITE_URL}/response-action`;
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
            console.error("Error saving response action:", err);
        }
    };

    const handleStatusAdvance = async (action) => {
        const nextStatus = statusFlow[action.status];
        if (!nextStatus) return;
        try {
            await fetch(`${import.meta.env.VITE_SATELLITE_URL}/response-action/${action.id}/status`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                body: JSON.stringify({ status: nextStatus }),
            });
            onUpdate();
        } catch (err) {
            console.error("Error advancing status:", err);
        }
    };

    const handleEdit = (action) => {
        setForm({
            actionType: action.actionType,
            title: action.title,
            description: action.description || "",
            target: action.target || "",
            assignedTo: action.assignedTo || "",
            priority: action.priority,
            notes: action.notes || "",
        });
        setEditingId(action.id);
        setShowForm(true);
    };

    const handleDelete = async (id) => {
        if (!confirm("Delete this response action?")) return;
        try {
            await fetch(`${import.meta.env.VITE_SATELLITE_URL}/response-action/${id}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` },
            });
            onUpdate();
        } catch (err) {
            console.error("Error deleting action:", err);
        }
    };

    // Summary stats
    const stats = {
        total: actions.length,
        completed: actions.filter(a => a.status === "COMPLETED" || a.status === "VERIFIED").length,
        inProgress: actions.filter(a => a.status === "IN_PROGRESS").length,
        planned: actions.filter(a => a.status === "PLANNED").length,
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-4">
                <div>
                    <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">
                        Response Actions ({actions.length})
                    </h3>
                    <div className="flex gap-4 text-xs text-gray-500 dark:text-gray-400 mt-1">
                        <span>{stats.planned} planned</span>
                        <span>{stats.inProgress} in progress</span>
                        <span>{stats.completed} completed</span>
                    </div>
                </div>
                <button
                    onClick={() => { setShowForm(true); setEditingId(null); setForm(emptyForm); }}
                    className="flex items-center gap-1 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg"
                >
                    <Plus size={14} />
                    Add Action
                </button>
            </div>

            {showForm && (
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 mb-4 border border-gray-200 dark:border-gray-600">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
                        <div>
                            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Action Type *</label>
                            <select value={form.actionType} onChange={(e) => setForm(p => ({ ...p, actionType: e.target.value }))} className={inputClass}>
                                {actionTypeOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Title *</label>
                            <input type="text" value={form.title} onChange={(e) => setForm(p => ({ ...p, title: e.target.value }))} className={inputClass} placeholder="Action title" />
                        </div>
                        <div>
                            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Priority</label>
                            <select value={form.priority} onChange={(e) => setForm(p => ({ ...p, priority: e.target.value }))} className={inputClass}>
                                <option value="CRITICAL">Critical</option>
                                <option value="HIGH">High</option>
                                <option value="MEDIUM">Medium</option>
                                <option value="LOW">Low</option>
                            </select>
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                        <div>
                            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Target</label>
                            <input type="text" value={form.target} onChange={(e) => setForm(p => ({ ...p, target: e.target.value }))} className={inputClass} placeholder="e.g., 192.168.1.50, DC01" />
                        </div>
                        <div>
                            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Assigned To</label>
                            <input type="text" value={form.assignedTo} onChange={(e) => setForm(p => ({ ...p, assignedTo: e.target.value }))} className={inputClass} placeholder="Team member name" />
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

            {/* Actions Table */}
            <div className="overflow-x-auto">
                <table className="min-w-full">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                        <tr>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Priority</th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Action</th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Type</th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Target</th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Assigned</th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Status</th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                        {actions.map((action) => (
                            <tr key={action.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                <td className="px-4 py-2">
                                    <span className={`inline-flex px-2 py-0.5 text-xs font-semibold rounded-full ${priorityColors[action.priority]}`}>
                                        {action.priority}
                                    </span>
                                </td>
                                <td className="px-4 py-2">
                                    <div className="font-medium text-sm text-gray-900 dark:text-gray-100">{action.title}</div>
                                    {action.description && <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{action.description}</div>}
                                </td>
                                <td className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400">
                                    {action.actionType.replace(/_/g, ' ')}
                                </td>
                                <td className="px-4 py-2 text-sm font-mono text-gray-600 dark:text-gray-400">{action.target || "-"}</td>
                                <td className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400">{action.assignedTo || "-"}</td>
                                <td className="px-4 py-2">
                                    <div className="flex items-center gap-1">
                                        <span className={`inline-flex px-2 py-0.5 text-xs font-semibold rounded-full ${statusColors[action.status]}`}>
                                            {action.status.replace(/_/g, ' ')}
                                        </span>
                                        {statusFlow[action.status] && (
                                            <button
                                                onClick={() => handleStatusAdvance(action)}
                                                className="p-0.5 text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400"
                                                title={`Advance to ${statusFlow[action.status].replace(/_/g, ' ')}`}
                                            >
                                                <ChevronRight size={14} />
                                            </button>
                                        )}
                                    </div>
                                </td>
                                <td className="px-4 py-2">
                                    <div className="flex gap-1">
                                        <button onClick={() => handleEdit(action)} className="p-1 text-gray-400 hover:text-indigo-600"><Edit2 size={14} /></button>
                                        <button onClick={() => handleDelete(action.id)} className="p-1 text-gray-400 hover:text-red-600"><Trash2 size={14} /></button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {actions.length === 0 && (
                    <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                        No response actions recorded. Add actions to track containment and remediation work.
                    </div>
                )}
            </div>
        </div>
    );
}

export default ResponseActionsTab;
