import { useEffect, useState } from "react";

const statusOptions = [
    { value: "PLANNED", label: "Planned" },
    { value: "ACTIVE", label: "Active" },
    { value: "COMPLETED", label: "Completed" },
    { value: "CANCELED", label: "Canceled" }
];

const typeOptions = [
    { value: "NETWORK_PENTEST", label: "Network Penetration Test" },
    { value: "WEB_APP_PENTEST", label: "Web Application Penetration Test" },
    { value: "MOBILE_APP_PENTEST", label: "Mobile Application Penetration Test" },
    { value: "API_PENTEST", label: "API Penetration Test" },
    { value: "CLOUD_SECURITY", label: "Cloud Security Assessment" },
    { value: "IOT_PENTEST", label: "IoT Penetration Test" },
    { value: "PHYSICAL_SECURITY", label: "Physical Security Assessment" },
    { value: "SOCIAL_ENGINEERING", label: "Social Engineering Assessment" },
    { value: "RED_TEAM", label: "Red Team Exercise" },
    { value: "PURPLE_TEAM", label: "Purple Team Exercise" },
    { value: "VULNERABILITY_ASSESSMENT", label: "Vulnerability Assessment" },
    { value: "COMPLIANCE_AUDIT", label: "Compliance Audit" },
    { value: "INCIDENT_RESPONSE", label: "Incident Response" }
];

const methodologyOptions = [
    { value: "BLACK_BOX", label: "Black Box" },
    { value: "GRAY_BOX", label: "Gray Box" },
    { value: "WHITE_BOX", label: "White Box" },
    { value: "HYBRID", label: "Hybrid" }
];

const riskToleranceOptions = [
    { value: "LOW", label: "Low" },
    { value: "MEDIUM", label: "Medium" },
    { value: "HIGH", label: "High" },
    { value: "CRITICAL", label: "Critical" }
];

const complianceOptions = [
    "SOC 2", "PCI-DSS", "HIPAA", "ISO 27001", "NIST", "FedRAMP", "GDPR", "SOX", "FISMA", "CMMC"
];

const classificationOptions = [
    { value: "MALWARE", label: "Malware" },
    { value: "RANSOMWARE", label: "Ransomware" },
    { value: "PHISHING", label: "Phishing" },
    { value: "INSIDER_THREAT", label: "Insider Threat" },
    { value: "DATA_BREACH", label: "Data Breach" },
    { value: "DDOS", label: "DDoS" },
    { value: "APT", label: "APT" },
    { value: "UNAUTHORIZED_ACCESS", label: "Unauthorized Access" },
    { value: "SUPPLY_CHAIN", label: "Supply Chain" },
    { value: "CREDENTIAL_COMPROMISE", label: "Credential Compromise" },
    { value: "WEB_APPLICATION_ATTACK", label: "Web Application Attack" },
    { value: "OTHER", label: "Other" },
];

const severityOptions = [
    { value: "P1", label: "P1 - Critical" },
    { value: "P2", label: "P2 - High" },
    { value: "P3", label: "P3 - Medium" },
    { value: "P4", label: "P4 - Low" },
];

const allPhases = [
    { value: "DETECTION", label: "Detection" },
    { value: "TRIAGE", label: "Triage" },
    { value: "CONTAINMENT", label: "Containment" },
    { value: "ERADICATION", label: "Eradication" },
    { value: "RECOVERY", label: "Recovery" },
    { value: "POST_INCIDENT", label: "Post-Incident" },
    { value: "CLOSED", label: "Closed" },
];

const NewEngagementModal = ({ isOpen, onClose, onSave, customers = [], initialData = null }) => {
    const [form, setForm] = useState({
        name: "",
        description: "",
        customerId: "",
        startDate: "",
        endDate: "",
        status: "PLANNED",
        type: "NETWORK_PENTEST",
        methodology: "BLACK_BOX",
        riskTolerance: "MEDIUM",
        complianceFrameworks: [],
        businessCriticalHours: { start: "", end: "", timezone: "EST" },
        criticalSystems: [],
        previousEngagements: [],
        budgetHours: "",
        maxConcurrentTesters: "",
        // IR-specific fields
        irClassification: "OTHER",
        irSeverity: "P3",
        irDetectedAt: "",
        irReportedBy: "",
        irDetectionMethod: "",
        irActivePhases: ["DETECTION", "TRIAGE", "CONTAINMENT", "ERADICATION", "RECOVERY", "POST_INCIDENT", "CLOSED"],
    });

    useEffect(() => {
        if (isOpen) {
            if (initialData) {
                // Edit mode - populate with existing data
                setForm({
                    name: initialData.name || "",
                    description: initialData.description || "",
                    customerId: initialData.customerId || "",
                    startDate: initialData.startDate ? new Date(initialData.startDate).toISOString().split('T')[0] : "",
                    endDate: initialData.endDate ? new Date(initialData.endDate).toISOString().split('T')[0] : "",
                    status: initialData.status || "PLANNED",
                    type: initialData.type || "NETWORK_PENTEST",
                    methodology: initialData.methodology || "BLACK_BOX",
                    riskTolerance: initialData.riskTolerance || "MEDIUM",
                    complianceFrameworks: Array.isArray(initialData.complianceFrameworks) ? initialData.complianceFrameworks : [],
                    businessCriticalHours: initialData.businessCriticalHours || { start: "", end: "", timezone: "EST" },
                    criticalSystems: Array.isArray(initialData.criticalSystems) ? initialData.criticalSystems : [],
                    previousEngagements: Array.isArray(initialData.previousEngagements) ? initialData.previousEngagements : [],
                    budgetHours: initialData.budgetHours || "",
                    maxConcurrentTesters: initialData.maxConcurrentTesters || "",
                });
            } else {
                // Create mode - reset form
                setForm({
                    name: "",
                    description: "",
                    customerId: customers[0]?.id || "",
                    startDate: "",
                    endDate: "",
                    status: "PLANNED",
                    type: "NETWORK_PENTEST",
                    methodology: "BLACK_BOX",
                    riskTolerance: "MEDIUM",
                    complianceFrameworks: [],
                    businessCriticalHours: "",
                    criticalSystems: [],
                    budgetHours: "",
                    maxConcurrentTesters: "",
                    irClassification: "OTHER",
                    irSeverity: "P3",
                    irDetectedAt: "",
                    irReportedBy: "",
                    irDetectionMethod: "",
                    irActivePhases: ["DETECTION", "TRIAGE", "CONTAINMENT", "ERADICATION", "RECOVERY", "POST_INCIDENT", "CLOSED"],
                });
            }
        }
    }, [isOpen, initialData, customers]);

    const handleChange = (e) => {
        const { name, value, type } = e.target;
        if (type === 'number') {
            setForm((prev) => ({ ...prev, [name]: value ? parseInt(value) : "" }));
        } else {
            setForm((prev) => ({ ...prev, [name]: value }));
        }
    };

    const isIR = form.type === "INCIDENT_RESPONSE";

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!form.name || !form.customerId || !form.startDate || !form.status) {
            alert("Please fill in all required fields");
            return;
        }

        const { irClassification, irSeverity, irDetectedAt, irReportedBy, irDetectionMethod, irActivePhases, ...rest } = form;

        const submitData = {
            ...rest,
            status: isIR ? "ACTIVE" : form.status,
            budgetHours: form.budgetHours ? parseInt(form.budgetHours) : null,
            maxConcurrentTesters: form.maxConcurrentTesters ? parseInt(form.maxConcurrentTesters) : null,
            businessCriticalHours: (form.businessCriticalHours?.start || form.businessCriticalHours?.end) ? form.businessCriticalHours : null,
        };

        if (isIR) {
            submitData.incident = {
                classification: irClassification,
                severity: irSeverity,
                detectedAt: irDetectedAt || null,
                reportedBy: irReportedBy || null,
                detectionMethod: irDetectionMethod || null,
                activePhases: irActivePhases,
            };
        }

        onSave(submitData);
        onClose();
    };

    if (!isOpen) return null;

    return (
        <>
            <style>{`
                .checkbox-light {
                    appearance: none;
                    background-color: white !important;
                    border: 2px solid #d1d5db;
                    border-radius: 0.25rem;
                    width: 1rem;
                    height: 1rem;
                    position: relative;
                }
                .checkbox-light:checked {
                    background-color: #3b82f6 !important;
                    border-color: #3b82f6 !important;
                }
                .checkbox-light:checked::after {
                    content: '';
                    position: absolute;
                    left: 0.125rem;
                    top: 0rem;
                    width: 0.25rem;
                    height: 0.5rem;
                    border: solid white;
                    border-width: 0 2px 2px 0;
                    transform: rotate(45deg);
                }
                .checkbox-light:focus {
                    outline: none;
                    box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.5);
                }
            `}</style>
            <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg w-full max-w-lg p-6 max-h-[85vh] overflow-y-auto">
                <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-gray-100">
                    {initialData ? "Edit Engagement" : isIR ? "New Incident" : "New Engagement"}
                </h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">Engagement Name <span className="text-red-500">*</span></label>
                        <input
                            type="text"
                            name="name"
                            value={form.name}
                            onChange={handleChange}
                            required
                            className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                        />
                    </div>

                    <div>
                        <label className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">Description</label>
                        <textarea
                            name="description"
                            value={form.description}
                            onChange={handleChange}
                            rows="3"
                            placeholder="Brief description of the engagement..."
                            className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors resize-vertical"
                        />
                    </div>

                    <div>
                        <label className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">Customer <span className="text-red-500">*</span></label>
                        <select
                            name="customerId"
                            value={form.customerId}
                            onChange={handleChange}
                            required
                            className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                        >
                            <option value="">Select a customer</option>
                            {customers.map((cust) => (
                                <option key={cust.id} value={cust.id}>
                                    {cust.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="flex gap-4">
                        <div className="flex-1">
                            <label className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">Start Date <span className="text-red-500">*</span></label>
                            <input
                                type="date"
                                name="startDate"
                                value={form.startDate}
                                onChange={handleChange}
                                required
                                className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                            />
                        </div>
                        <div className="flex-1">
                            <label className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">End Date <span className="text-red-500">*</span></label>
                            <input
                                type="date"
                                name="endDate"
                                value={form.endDate}
                                onChange={handleChange}
                                required
                                className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">Status <span className="text-red-500">*</span></label>
                        <select
                            name="status"
                            value={form.status}
                            onChange={handleChange}
                            required
                            className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                        >
                            {statusOptions.map((status) => (
                                <option key={status.value} value={status.value}>
                                    {status.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="flex gap-4">
                        <div className="flex-1">
                            <label className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">Engagement Type</label>
                            <select
                                name="type"
                                value={form.type}
                                onChange={handleChange}
                                className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                            >
                                {typeOptions.map((type) => (
                                    <option key={type.value} value={type.value}>
                                        {type.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                        {!isIR && (
                            <div className="flex-1">
                                <label className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">Methodology</label>
                                <select
                                    name="methodology"
                                    value={form.methodology}
                                    onChange={handleChange}
                                    className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                                >
                                    {methodologyOptions.map((methodology) => (
                                        <option key={methodology.value} value={methodology.value}>
                                            {methodology.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}
                    </div>

                    {/* IR-Specific Fields */}
                    {isIR && (
                        <>
                            <div className="flex gap-4">
                                <div className="flex-1">
                                    <label className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">Classification <span className="text-red-500">*</span></label>
                                    <select
                                        name="irClassification"
                                        value={form.irClassification}
                                        onChange={handleChange}
                                        className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                                    >
                                        {classificationOptions.map((c) => (
                                            <option key={c.value} value={c.value}>{c.label}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="flex-1">
                                    <label className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">Severity <span className="text-red-500">*</span></label>
                                    <select
                                        name="irSeverity"
                                        value={form.irSeverity}
                                        onChange={handleChange}
                                        className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                                    >
                                        {severityOptions.map((s) => (
                                            <option key={s.value} value={s.value}>{s.label}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                            <div>
                                <label className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">Detection Date/Time</label>
                                <input
                                    type="datetime-local"
                                    name="irDetectedAt"
                                    value={form.irDetectedAt}
                                    onChange={handleChange}
                                    className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                                />
                            </div>
                            <div className="flex gap-4">
                                <div className="flex-1">
                                    <label className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">Reported By</label>
                                    <input
                                        type="text"
                                        name="irReportedBy"
                                        value={form.irReportedBy}
                                        onChange={handleChange}
                                        placeholder="Who reported the incident?"
                                        className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                                    />
                                </div>
                                <div className="flex-1">
                                    <label className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">Detection Method</label>
                                    <input
                                        type="text"
                                        name="irDetectionMethod"
                                        value={form.irDetectionMethod}
                                        onChange={handleChange}
                                        placeholder="e.g., SIEM alert, EDR, user report"
                                        className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                                    />
                                </div>
                            </div>

                            {/* Active Phases Selection */}
                            <div>
                                <label className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">Active Phases</label>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">Select the phases this incident will go through. Uncheck phases you want to skip.</p>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                    {allPhases.map((phase) => (
                                        <label key={phase.value} className="flex items-center gap-2 p-2 rounded border border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer transition-colors">
                                            <input
                                                type="checkbox"
                                                checked={form.irActivePhases.includes(phase.value)}
                                                onChange={() => {
                                                    setForm((prev) => {
                                                        const current = prev.irActivePhases;
                                                        const updated = current.includes(phase.value)
                                                            ? current.filter((p) => p !== phase.value)
                                                            : [...current, phase.value].sort((a, b) => allPhases.findIndex(p => p.value === a) - allPhases.findIndex(p => p.value === b));
                                                        return { ...prev, irActivePhases: updated };
                                                    });
                                                }}
                                                className="rounded border-gray-300 dark:border-gray-600 text-indigo-600 focus:ring-indigo-500"
                                            />
                                            <span className="text-sm text-gray-700 dark:text-gray-300">{phase.label}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                        </>
                    )}

                    <div>
                        <label className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">Risk Tolerance</label>
                        <select
                            name="riskTolerance"
                            value={form.riskTolerance}
                            onChange={handleChange}
                            className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                        >
                            {riskToleranceOptions.map((risk) => (
                                <option key={risk.value} value={risk.value}>
                                    {risk.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="flex gap-4">
                        <div className="flex-1">
                            <label className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">Budget Hours</label>
                            <input
                                type="number"
                                name="budgetHours"
                                value={form.budgetHours}
                                onChange={handleChange}
                                min="1"
                                placeholder="Total authorized testing hours"
                                className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                            />
                        </div>
                        <div className="flex-1">
                            <label className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">Max Concurrent Testers</label>
                            <input
                                type="number"
                                name="maxConcurrentTesters"
                                value={form.maxConcurrentTesters}
                                onChange={handleChange}
                                min="1"
                                placeholder="Resource constraints"
                                className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">Compliance Frameworks</label>
                        <div className="grid grid-cols-2 gap-2 p-3 border border-gray-300 dark:border-gray-600 rounded bg-gray-50 dark:bg-gray-800/50 max-h-32 overflow-y-auto">
                            {complianceOptions.map((compliance) => (
                                <label key={compliance} className="flex items-center gap-2">
                                    <input
                                        type="checkbox"
                                        checked={form.complianceFrameworks.includes(compliance)}
                                        onChange={(e) => {
                                            if (e.target.checked) {
                                                setForm(prev => ({
                                                    ...prev,
                                                    complianceFrameworks: [...prev.complianceFrameworks, compliance]
                                                }));
                                            } else {
                                                setForm(prev => ({
                                                    ...prev,
                                                    complianceFrameworks: prev.complianceFrameworks.filter(c => c !== compliance)
                                                }));
                                            }
                                        }}
                                        className="checkbox-light"
                                    />
                                    <span className="text-sm text-gray-700 dark:text-gray-300">{compliance}</span>
                                </label>
                            ))}
                        </div>
                    </div>

                    <div>
                        <label className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">Business Critical Hours</label>
                        <div className="grid grid-cols-3 gap-2">
                            <div>
                                <input
                                    type="time"
                                    value={form.businessCriticalHours.start}
                                    onChange={(e) => setForm(prev => ({
                                        ...prev,
                                        businessCriticalHours: { ...prev.businessCriticalHours, start: e.target.value }
                                    }))}
                                    className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                                    placeholder="Start time"
                                />
                            </div>
                            <div>
                                <input
                                    type="time"
                                    value={form.businessCriticalHours.end}
                                    onChange={(e) => setForm(prev => ({
                                        ...prev,
                                        businessCriticalHours: { ...prev.businessCriticalHours, end: e.target.value }
                                    }))}
                                    className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                                    placeholder="End time"
                                />
                            </div>
                            <div>
                                <select
                                    value={form.businessCriticalHours.timezone}
                                    onChange={(e) => setForm(prev => ({
                                        ...prev,
                                        businessCriticalHours: { ...prev.businessCriticalHours, timezone: e.target.value }
                                    }))}
                                    className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                                >
                                    <option value="EST">EST</option>
                                    <option value="CST">CST</option>
                                    <option value="MST">MST</option>
                                    <option value="PST">PST</option>
                                    <option value="UTC">UTC</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-4">
                        <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-300 dark:bg-gray-600 rounded text-gray-800 dark:text-white">
                            Cancel
                        </button>
                        <button type="submit" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded font-semibold">
                            {initialData ? "Update" : "Create"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
        </>
    );
};

export default NewEngagementModal;
