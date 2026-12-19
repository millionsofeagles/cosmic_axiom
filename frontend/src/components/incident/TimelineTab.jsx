import { useState } from "react";
import { Plus, Edit2, Trash2, X, Check } from "lucide-react";

const eventTypeOptions = [
    { value: "INITIAL_ACCESS", label: "Initial Access" },
    { value: "EXECUTION", label: "Execution" },
    { value: "PERSISTENCE", label: "Persistence" },
    { value: "LATERAL_MOVEMENT", label: "Lateral Movement" },
    { value: "EXFILTRATION", label: "Exfiltration" },
    { value: "DETECTION", label: "Detection" },
    { value: "CONTAINMENT_ACTION", label: "Containment Action" },
    { value: "ERADICATION_ACTION", label: "Eradication Action" },
    { value: "RECOVERY_ACTION", label: "Recovery Action" },
    { value: "COMMUNICATION", label: "Communication" },
    { value: "EVIDENCE_COLLECTION", label: "Evidence Collection" },
    { value: "OTHER", label: "Other" },
];

const eventTypeColors = {
    INITIAL_ACCESS: "border-red-500 bg-red-50 dark:bg-red-900/20",
    EXECUTION: "border-red-400 bg-red-50 dark:bg-red-900/20",
    PERSISTENCE: "border-orange-500 bg-orange-50 dark:bg-orange-900/20",
    LATERAL_MOVEMENT: "border-orange-400 bg-orange-50 dark:bg-orange-900/20",
    EXFILTRATION: "border-red-600 bg-red-50 dark:bg-red-900/20",
    DETECTION: "border-yellow-500 bg-yellow-50 dark:bg-yellow-900/20",
    CONTAINMENT_ACTION: "border-blue-500 bg-blue-50 dark:bg-blue-900/20",
    ERADICATION_ACTION: "border-purple-500 bg-purple-50 dark:bg-purple-900/20",
    RECOVERY_ACTION: "border-green-500 bg-green-50 dark:bg-green-900/20",
    COMMUNICATION: "border-gray-500 bg-gray-50 dark:bg-gray-700/50",
    EVIDENCE_COLLECTION: "border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20",
    OTHER: "border-gray-400 bg-gray-50 dark:bg-gray-700/50",
};

const emptyForm = { occurredAt: "", eventType: "OTHER", title: "", description: "", source: "" };

function TimelineTab({ incident, onUpdate }) {
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const token = localStorage.getItem("token");
    const events = incident.timelineEvents || [];

    const inputClass = "w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 text-sm";

    const handleSave = async () => {
        if (!form.occurredAt || !form.title) return;
        try {
            const url = editingId
                ? `${import.meta.env.VITE_SATELLITE_URL}/timeline/${editingId}`
                : `${import.meta.env.VITE_SATELLITE_URL}/timeline`;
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
            console.error("Error saving timeline event:", err);
        }
    };

    const handleEdit = (event) => {
        setForm({
            occurredAt: event.occurredAt ? new Date(event.occurredAt).toISOString().slice(0, 16) : "",
            eventType: event.eventType,
            title: event.title,
            description: event.description || "",
            source: event.source || "",
        });
        setEditingId(event.id);
        setShowForm(true);
    };

    const handleDelete = async (id) => {
        if (!confirm("Delete this timeline event?")) return;
        try {
            await fetch(`${import.meta.env.VITE_SATELLITE_URL}/timeline/${id}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` },
            });
            onUpdate();
        } catch (err) {
            console.error("Error deleting timeline event:", err);
        }
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Event Timeline</h3>
                <button
                    onClick={() => { setShowForm(true); setEditingId(null); setForm(emptyForm); }}
                    className="flex items-center gap-1 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition-colors"
                >
                    <Plus size={14} />
                    Add Event
                </button>
            </div>

            {/* Add/Edit Form */}
            {showForm && (
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 mb-4 border border-gray-200 dark:border-gray-600">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                        <div>
                            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Date/Time *</label>
                            <input type="datetime-local" value={form.occurredAt} onChange={(e) => setForm(p => ({ ...p, occurredAt: e.target.value }))} className={inputClass} />
                        </div>
                        <div>
                            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Event Type</label>
                            <select value={form.eventType} onChange={(e) => setForm(p => ({ ...p, eventType: e.target.value }))} className={inputClass}>
                                {eventTypeOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                            </select>
                        </div>
                    </div>
                    <div className="mb-3">
                        <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Title *</label>
                        <input type="text" value={form.title} onChange={(e) => setForm(p => ({ ...p, title: e.target.value }))} className={inputClass} placeholder="Brief description of the event" />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                        <div>
                            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Description</label>
                            <textarea value={form.description} onChange={(e) => setForm(p => ({ ...p, description: e.target.value }))} className={inputClass} rows="2" />
                        </div>
                        <div>
                            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Source</label>
                            <input type="text" value={form.source} onChange={(e) => setForm(p => ({ ...p, source: e.target.value }))} className={inputClass} placeholder="e.g., SIEM, EDR, Analyst" />
                        </div>
                    </div>
                    <div className="flex gap-2">
                        <button onClick={handleSave} className="flex items-center gap-1 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white text-sm rounded-lg"><Check size={14} />Save</button>
                        <button onClick={() => { setShowForm(false); setEditingId(null); }} className="flex items-center gap-1 px-3 py-1.5 bg-gray-300 dark:bg-gray-600 text-gray-800 dark:text-white text-sm rounded-lg"><X size={14} />Cancel</button>
                    </div>
                </div>
            )}

            {/* Timeline */}
            <div className="relative">
                {events.length > 0 && <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-200 dark:bg-gray-600" />}
                <div className="space-y-4">
                    {events.map((event) => (
                        <div key={event.id} className={`relative pl-10 border-l-4 rounded-r-lg p-3 ${eventTypeColors[event.eventType] || eventTypeColors.OTHER}`}>
                            <div className="absolute left-2 top-4 w-3 h-3 rounded-full bg-white dark:bg-gray-800 border-2 border-current" />
                            <div className="flex justify-between items-start">
                                <div>
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                                            {new Date(event.occurredAt).toLocaleString()}
                                        </span>
                                        <span className="text-xs px-1.5 py-0.5 rounded bg-white/50 dark:bg-gray-800/50 text-gray-600 dark:text-gray-300">
                                            {event.eventType.replace(/_/g, ' ')}
                                        </span>
                                    </div>
                                    <div className="font-medium text-gray-900 dark:text-gray-100">{event.title}</div>
                                    {event.description && <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">{event.description}</div>}
                                    {event.source && <div className="text-xs text-gray-500 dark:text-gray-500 mt-1">Source: {event.source}</div>}
                                </div>
                                <div className="flex gap-1 ml-2 flex-shrink-0">
                                    <button onClick={() => handleEdit(event)} className="p-1 text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400"><Edit2 size={14} /></button>
                                    <button onClick={() => handleDelete(event.id)} className="p-1 text-gray-400 hover:text-red-600 dark:hover:text-red-400"><Trash2 size={14} /></button>
                                </div>
                            </div>
                        </div>
                    ))}
                    {events.length === 0 && (
                        <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                            No timeline events yet. Add the first event to start building the incident timeline.
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default TimelineTab;
