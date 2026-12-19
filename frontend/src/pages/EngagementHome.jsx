import { ArrowLeft, Code, ExternalLink, FileText, ImagePlus, Loader2, Pencil, Plus, Save, Shield, Sparkles, Target, Trash2, User, X } from "lucide-react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useCallback, useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import ImageManagementModal from "../components/ImageManagementModal";
import NewEngagementModal from "../components/NewEngagementModal";
import RecordsTab from "../components/RecordsTab";
import { RECORD_TYPES } from "../records";
import ScopeModal from "../components/ScopeModal";
import AssistantPanel from "../assistant/AssistantPanel";
import { assistantStatus } from "../assistant/api";
import { TABS, engagementKindLabel, profileOf } from "../profiles";
import QaResultSummary from "../qa/QaResultSummary";
import QaTab from "../qa/QaTab";
import { runQaScan } from "../qa/shared";
import ScoreEditor, { ScoreChip } from "../scoring/ScoreEditor";
import { severityEnumFor } from "../scoring";
import OperatorLog from "./OperatorLog";

const API = import.meta.env.VITE_SATELLITE_URL;
const authHeaders = () => ({ Authorization: `Bearer ${localStorage.getItem("token")}` });

/** fetch + JSON, throwing the server's message on a non-2xx. */
async function api(path, { method = "GET", body } = {}) {
    const res = await fetch(`${API}${path}`, {
        method,
        headers: { ...authHeaders(), ...(body ? { "Content-Type": "application/json" } : {}) },
        body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new Error(data?.error || `Request failed (${res.status})`);
    return data;
}

const SEVERITY_STYLES = {
    CRITICAL: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
    HIGH: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300",
    MEDIUM: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300",
    LOW: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
};

const card = "rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4";
const button = "inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors";
const primary = `${button} bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50`;
const secondary = `${button} border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700`;
const input = "w-full rounded-lg border border-gray-300 dark:border-gray-600 px-3 py-2 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100";

const formatDate = (d) => (d ? new Date(d).toLocaleDateString() : "—");

// A single engagement from forge carries `customer` as an object, a list
// entry as the name; read either.
const customerName = (e) => (typeof e?.customer === "string" ? e.customer : e?.customer?.name || e?.customerName || "");

/**
 * An engagement's home: everything about one engagement in one place, as tabs
 * chosen by its profile (src/profiles). /engagements/:engagementId?tab=<key>
 */
function EngagementHome() {
    const { engagementId } = useParams();
    const [searchParams, setSearchParams] = useSearchParams();
    const [engagement, setEngagement] = useState(null);
    const [report, setReport] = useState(null);
    const [error, setError] = useState("");
    const [assistant, setAssistant] = useState({ enabled: false });
    const [assistantOpen, setAssistantOpen] = useState(false);

    useEffect(() => { assistantStatus().then(setAssistant); }, []);

    const load = useCallback(async () => {
        try {
            setEngagement(await api(`/engagement/${engagementId}`));
            const reports = await api("/reports");
            setReport((Array.isArray(reports) ? reports : []).find((r) => r.engagementId === engagementId) || null);
            setError("");
        } catch (err) {
            setError(err.message);
        }
    }, [engagementId]);

    useEffect(() => { load(); }, [load]);

    if (error) return <div className="p-6 text-red-600 dark:text-red-400">{error}</div>;
    if (!engagement) return <div className="p-6 flex justify-center"><Loader2 className="animate-spin text-gray-400" /></div>;

    const profile = profileOf(engagement);
    const tab = profile.tabs.includes(searchParams.get("tab")) ? searchParams.get("tab") : profile.tabs[0];

    return (
        <div className="p-6 max-w-6xl mx-auto space-y-6">
            <div className="flex items-start gap-3">
                <Link to="/engagements" className="p-2 mt-1 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800" title="All engagements">
                    <ArrowLeft size={18} />
                </Link>
                <div className="flex-1">
                    <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">{engagement.name}</h1>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        {customerName(engagement)} · {engagementKindLabel(engagement)} · {engagement.status?.toLowerCase()}
                    </p>
                </div>
                {assistant.enabled && (
                    <button onClick={() => setAssistantOpen((o) => !o)} className={secondary} aria-pressed={assistantOpen}>
                        <Sparkles size={16} /> Assistant
                    </button>
                )}
            </div>
            <AssistantPanel engagementId={engagementId} open={assistantOpen} onClose={() => setAssistantOpen(false)} />

            {/* The border is on a wrapper: drawn on the scrolling strip itself, tabs
                overlapping it overflow vertically, and browsers with classic
                scrollbars then show a vertical one beside the tabs. */}
            <div className="border-b border-gray-200 dark:border-gray-700">
            <nav className="flex gap-1 overflow-x-auto overflow-y-hidden" aria-label="Engagement sections">
                {profile.tabs.map((key) => (
                    <button
                        key={key}
                        onClick={() => setSearchParams({ tab: key })}
                        aria-current={tab === key ? "page" : undefined}
                        className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium whitespace-nowrap border-b-2 ${tab === key
                            ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
                            : "border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"}`}
                    >
                        {TABS[key].ai && <Sparkles size={14} className="text-indigo-500 dark:text-indigo-400" />}
                        {profile.tabLabels?.[key] ?? TABS[key].label}
                    </button>
                ))}
            </nav>
            </div>

            {tab === "overview" && <OverviewTab engagement={engagement} report={report} onChanged={load} />}
            {TABS[tab].records && <RecordsTab key={tab} engagementId={engagementId} config={RECORD_TYPES[TABS[tab].records]} />}
            {tab === "scope" && <ScopeTab engagement={engagement} onChanged={load} />}
            {tab === "findings" && <FindingsTab engagement={engagement} report={report} onReportCreated={load} />}
            {tab === "qa" && <QaTab engagement={engagement} report={report} />}
            {tab === "log" && <OperatorLog engagementId={engagementId} embedded />}
            {tab === "roe" && <RoeTab engagement={engagement} />}
            {tab === "report" && <ReportTab engagement={engagement} report={report} onReportCreated={load} />}
        </div>
    );
}

function OverviewTab({ engagement, report, onChanged }) {
    const [editing, setEditing] = useState(false);
    const [customers, setCustomers] = useState([]);
    const profile = profileOf(engagement);

    const openEdit = async () => {
        setCustomers(await api("/customer").catch(() => []));
        setEditing(true);
    };
    const save = async (data) => {
        await api(`/engagement/${engagement.id}`, { method: "PUT", body: data });
        await onChanged();
    };

    const facts = [
        ["Customer", customerName(engagement)],
        ["Kind", profile.label],
        ...(profile.usesTestingType ? [["Type", engagementKindLabel(engagement)], ["Methodology", engagement.methodology?.replace(/_/g, " ").toLowerCase()]] : []),
        ["Status", engagement.status?.toLowerCase()],
        ["Start", formatDate(engagement.startDate)],
        ["End", formatDate(engagement.endDate)],
        ["Contact", [engagement.contactName, engagement.contactEmail].filter(Boolean).join(" · ") || "—"],
        ["Report", report ? report.title : "Not started"],
    ];

    return (
        <div className="space-y-4">
            <div className={card}>
                <div className="flex items-center justify-between mb-3">
                    <h2 className="font-medium text-gray-900 dark:text-white">Details</h2>
                    <button onClick={openEdit} className={secondary}><Pencil size={14} /> Edit</button>
                </div>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 text-sm">
                    {facts.map(([k, v]) => (
                        <div key={k} className="flex gap-2">
                            <dt className="w-28 shrink-0 text-gray-500 dark:text-gray-400">{k}</dt>
                            <dd className="text-gray-900 dark:text-gray-100">{v || "—"}</dd>
                        </div>
                    ))}
                </dl>
                {engagement.description && <p className="mt-3 text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{engagement.description}</p>}
            </div>
            <NewEngagementModal isOpen={editing} onClose={() => setEditing(false)} onSave={save} customers={customers} initialData={engagement} />
        </div>
    );
}

function ScopeTab({ engagement, onChanged }) {
    const [managing, setManaging] = useState(false);
    const scopes = Array.isArray(engagement.scopes) ? engagement.scopes : [];
    return (
        <div className={card}>
            <div className="flex items-center justify-between mb-3">
                <h2 className="font-medium text-gray-900 dark:text-white">Scope ({scopes.length})</h2>
                <button onClick={() => setManaging(true)} className={secondary}><Target size={14} /> Manage scope</button>
            </div>
            {scopes.length === 0 ? (
                <p className="text-sm text-gray-500">Nothing in scope yet.</p>
            ) : (
                <table className="w-full text-sm">
                    <thead><tr className="text-left text-gray-500"><th className="py-1">Address</th><th>Status</th><th>Description</th></tr></thead>
                    <tbody>
                        {scopes.map((s) => (
                            <tr key={s.id} className="border-t border-gray-100 dark:border-gray-700">
                                <td className="py-1.5 font-mono text-gray-900 dark:text-gray-100">{s.address}</td>
                                <td className={s.inScope ? "text-green-700 dark:text-green-400" : "text-red-700 dark:text-red-400"}>{s.inScope ? "In scope" : "Out of scope"}</td>
                                <td className="text-gray-600 dark:text-gray-400">{s.description || "—"}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
            <ScopeModal isOpen={managing} onClose={() => { setManaging(false); onChanged(); }} engagement={engagement} onScopeUpdated={onChanged} />
        </div>
    );
}

/** The engagement's report, created on first need. */
async function ensureReport(engagement, report) {
    if (report) return report;
    return api("/reports", {
        method: "POST",
        body: { engagementId: engagement.id, title: `${customerName(engagement)} ${profileOf(engagement).label} report`.trim() },
    });
}

const emptyFinding = { title: "", severity: "MEDIUM" };

const dangerButton = `${button} bg-red-600 text-white hover:bg-red-700 disabled:opacity-50`;
const dangerOutline = `${button} border border-red-300 dark:border-red-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20`;

/** Asks before a finding is deleted; deletion is not undoable. */
function ConfirmDeleteFinding({ finding, onCancel, onConfirm, deleting, error }) {
    if (!finding) return null;
    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50" role="dialog" aria-modal="true" aria-label="Delete finding">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg w-full max-w-md p-6 space-y-4">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Delete this finding?</h2>
                <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded text-xs font-semibold ${SEVERITY_STYLES[finding.severity] || ""}`}>{finding.severity}</span>
                    <span className="text-sm text-gray-900 dark:text-gray-100">{finding.title}</span>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                    The finding and its attached evidence will be removed from this engagement's report. This cannot be undone.
                </p>
                {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
                <div className="flex justify-end gap-2">
                    <button onClick={onCancel} className={secondary} disabled={deleting}>Cancel</button>
                    <button onClick={onConfirm} className={dangerButton} disabled={deleting}>
                        {deleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />} Delete finding
                    </button>
                </div>
            </div>
        </div>
    );
}

function FindingsTab({ engagement, report, onReportCreated }) {
    const [searchParams, setSearchParams] = useSearchParams();
    const [sections, setSections] = useState([]);
    const [loading, setLoading] = useState(true);
    const [adding, setAdding] = useState(false);
    const [form, setForm] = useState(emptyFinding);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [imagesFor, setImagesFor] = useState(null); // the finding whose images are open
    const [uploading, setUploading] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState(null); // the section whose finding awaits delete confirmation
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState("");

    const loadSections = useCallback(async () => {
        if (!report) { setSections([]); setLoading(false); return; }
        try {
            const data = await api(`/reports/${report.id}/sections`);
            setSections(Array.isArray(data) ? data : []);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [report]);

    useEffect(() => { loadSections(); }, [loadSections]);

    const findings = sections
        .filter((s) => s.type?.toUpperCase() === "FINDING" && s.reportFinding)
        .sort((a, b) => (a.position ?? 0) - (b.position ?? 0));

    // Create a blank finding from just a title and severity, then go straight
    // to its edit page to write it up.
    const addFinding = async (e) => {
        e.preventDefault();
        setSaving(true);
        setError("");
        try {
            const r = await ensureReport(engagement, report);
            const created = await api("/sections", { method: "POST", body: { reportId: r.id, type: "FINDING", position: sections.length, ...form } });
            setForm(emptyFinding);
            setAdding(false);
            if (!report) await onReportCreated(); else await loadSections();
            if (created?.id) setSearchParams({ tab: "findings", finding: created.id });
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    // Image handlers, in the shape ImageManagementModal calls them.
    const refreshImages = async (findingId) => {
        const data = await api(`/reports/${report.id}/sections`);
        setSections(Array.isArray(data) ? data : []);
        setImagesFor((cur) => (cur ? (data.find((s) => s.reportFinding?.id === findingId) || cur) : cur));
    };
    const onUpload = async (reportFindingId, file, title, caption) => {
        setUploading(true);
        try {
            const imageData = await new Promise((resolve) => {
                const reader = new FileReader();
                reader.onload = () => resolve(String(reader.result).split(",")[1]);
                reader.readAsDataURL(file);
            });
            await api("/images", { method: "POST", body: { reportFindingId, title: title || file.name, caption: caption || "", imageData, mimeType: file.type } });
            await refreshImages(reportFindingId);
        } catch (err) {
            alert(err.message);
        } finally {
            setUploading(false);
        }
    };
    const onUpdate = async (imageId, field, value) => {
        await api(`/images/${imageId}`, { method: "PUT", body: { [field]: value } }).catch((err) => alert(err.message));
        await refreshImages(imagesFor?.reportFinding?.id);
    };
    const onDelete = async (imageId, reportFindingId) => {
        await api(`/images/${imageId}`, { method: "DELETE" }).catch((err) => alert(err.message));
        await refreshImages(reportFindingId);
    };

    const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

    // A finding opened full-page in the tab canvas, picked by ?finding=<sectionId>.
    const openSection = findings.find((s) => s.id === searchParams.get("finding"));
    const openFinding = (s) => setSearchParams({ tab: "findings", finding: s.id });
    const backToList = () => setSearchParams({ tab: "findings" });

    const askDelete = (s) => { setDeleteError(""); setDeleteTarget(s); };
    const doDelete = async () => {
        setDeleting(true);
        setDeleteError("");
        try {
            await api(`/sections/${deleteTarget.id}`, { method: "DELETE" });
            const wasOpen = openSection?.id === deleteTarget.id;
            setDeleteTarget(null);
            if (wasOpen) setSearchParams({ tab: "findings" });
            await loadSections();
        } catch (err) {
            setDeleteError(err.message);
        } finally {
            setDeleting(false);
        }
    };
    const deleteModal = (
        <ConfirmDeleteFinding
            finding={deleteTarget?.reportFinding}
            onCancel={() => setDeleteTarget(null)}
            onConfirm={doDelete}
            deleting={deleting}
            error={deleteError}
        />
    );

    if (!loading && openSection) {
        return (
            <>
                <FindingDetail key={openSection.id} section={openSection} engagement={engagement} onBack={backToList} onSaved={loadSections} onManageImages={() => setImagesFor(openSection)} onDelete={() => askDelete(openSection)} />
                {deleteModal}
                <ImageManagementModal
                    isOpen={!!imagesFor}
                    onClose={() => setImagesFor(null)}
                    images={imagesFor?.reportFinding?.images || []}
                    onUpload={onUpload}
                    onUpdate={onUpdate}
                    onDelete={onDelete}
                    reportFindingId={imagesFor?.reportFinding?.id}
                    uploading={uploading}
                />
            </>
        );
    }

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-medium text-gray-900 dark:text-white">Findings ({findings.length})</h2>
                <div className="flex gap-2">
                    {report && <Link to={`/report-writer/${report.id}`} className={secondary}><ExternalLink size={14} /> Add from library in the Report Writer</Link>}
                    <button onClick={() => setAdding((a) => !a)} className={primary}><Plus size={14} /> New finding</button>
                </div>
            </div>

            {adding && (
                <form onSubmit={addFinding} className={`${card} space-y-3`}>
                    <div className="flex flex-col md:flex-row gap-3">
                        <input className={`${input} md:flex-[3]`} placeholder="Finding title" aria-label="Title" value={form.title} onChange={set("title")} autoFocus required />
                        <select className={`${input} md:flex-1`} aria-label="Severity" value={form.severity} onChange={set("severity")}>
                            {["CRITICAL", "HIGH", "MEDIUM", "LOW"].map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
                        </select>
                    </div>
                    <p className="text-xs text-gray-500">
                        Creates a blank finding and opens its edit page.
                        {!report && " This engagement has no report yet; adding a finding starts one."}
                    </p>
                    {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
                    <div className="flex gap-2 justify-end">
                        <button type="button" onClick={() => setAdding(false)} className={secondary}>Cancel</button>
                        <button type="submit" disabled={saving} className={primary}>{saving && <Loader2 size={14} className="animate-spin" />} Create finding</button>
                    </div>
                </form>
            )}

            {loading ? (
                <div className="flex justify-center py-6"><Loader2 className="animate-spin text-gray-400" /></div>
            ) : findings.length === 0 ? (
                <p className={`${card} text-sm text-gray-500`}>No findings yet. Add one, then attach its screenshots and evidence here.</p>
            ) : (
                <ul className="space-y-3">
                    {findings.map((s) => {
                        const f = s.reportFinding;
                        const images = Array.isArray(f.images) ? f.images : [];
                        return (
                            <li key={s.id} className={card}>
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className={`px-2 py-0.5 rounded text-xs font-semibold ${SEVERITY_STYLES[f.severity] || ""}`}>{f.severity}</span>
                                    <h3 className="font-medium flex-1">
                                        <button onClick={() => openFinding(s)} className="text-left text-gray-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400 hover:underline">
                                            {f.title}
                                        </button>
                                    </h3>
                                    <button onClick={() => openFinding(s)} className={secondary} aria-label={`Edit ${f.title}`} title="Edit finding">
                                        <Pencil size={14} />
                                    </button>
                                    <button onClick={() => askDelete(s)} className={dangerOutline} aria-label={`Delete ${f.title}`} title="Delete finding">
                                        <Trash2 size={14} />
                                    </button>
                                </div>
                                {f.description && <p className="mt-2 text-sm text-gray-700 dark:text-gray-300 line-clamp-3 whitespace-pre-wrap">{f.description}</p>}
                                {f.createdBy && (
                                    <p className="mt-2 inline-flex items-center gap-1 text-xs text-gray-400 dark:text-gray-500">
                                        <User size={12} /> Added by {f.createdBy}
                                    </p>
                                )}
                                {images.length > 0 && (
                                    <div className="mt-3 flex gap-2 overflow-x-auto">
                                        {images.map((img) => (
                                            <img key={img.id} src={`data:${img.mimeType};base64,${img.imageData}`} alt={img.title}
                                                title={img.title} className="h-20 rounded border border-gray-200 dark:border-gray-700" />
                                        ))}
                                    </div>
                                )}
                            </li>
                        );
                    })}
                </ul>
            )}
            {deleteModal}
        </div>
    );
}

// How finding markdown is rendered: same approach as the assistant panel.
const findingMd = {
    p: (props) => <p className="my-2" {...props} />,
    ul: (props) => <ul className="my-2 ml-5 list-disc space-y-1" {...props} />,
    ol: (props) => <ol className="my-2 ml-5 list-decimal space-y-1" {...props} />,
    h1: (props) => <h4 className="mt-3 mb-1 font-semibold" {...props} />,
    h2: (props) => <h4 className="mt-3 mb-1 font-semibold" {...props} />,
    h3: (props) => <h4 className="mt-3 mb-1 font-semibold" {...props} />,
    code: ({ className, ...props }) => (
        <code className={`${className ?? ""} rounded bg-gray-100 dark:bg-gray-800 px-1 py-0.5 font-mono text-xs`} {...props} />
    ),
    pre: (props) => <pre className="my-2 overflow-x-auto rounded-lg bg-gray-100 dark:bg-gray-800 p-3 text-xs" {...props} />,
    table: (props) => <div className="my-2 overflow-x-auto"><table className="min-w-full text-xs border-collapse" {...props} /></div>,
    th: (props) => <th className="border border-gray-200 dark:border-gray-700 px-2 py-1 text-left font-semibold" {...props} />,
    td: (props) => <td className="border border-gray-200 dark:border-gray-700 px-2 py-1 align-top" {...props} />,
    a: (props) => <a className="text-indigo-600 dark:text-indigo-400 underline" target="_blank" rel="noreferrer" {...props} />,
};

const MD_FIELDS = [
    ["description", "Description", "What was found, where, and how it was confirmed."],
    ["reproductionSteps", "Reproduction steps", "Numbered steps to reproduce, with commands, payloads and expected results."],
    ["impact", "Impact", "What an attacker gains, and what it costs the business."],
    ["recommendation", "Recommendation", "How to fix or mitigate, in priority order."],
];

const SEVERITIES = ["CRITICAL", "HIGH", "MEDIUM", "LOW"];

/** Chips with inline add/remove: type, press Enter (or comma) to add. */
function ChipEditor({ values, onChange, placeholder, chipClass }) {
    const [text, setText] = useState("");
    const add = () => {
        const v = text.trim().replace(/,+$/, "");
        if (v && !values.includes(v)) onChange([...values, v]);
        setText("");
    };
    return (
        <div className="flex flex-wrap items-center gap-2">
            {values.map((v) => (
                <span key={v} className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs ${chipClass}`}>
                    {v}
                    <button onClick={() => onChange(values.filter((x) => x !== v))} aria-label={`Remove ${v}`}
                        className="hover:text-red-600 dark:hover:text-red-400"><X size={12} /></button>
                </span>
            ))}
            <input
                className={`${input} !w-48 text-xs py-1`}
                placeholder={placeholder}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(); } }}
                onBlur={add}
            />
        </div>
    );
}

/**
 * One finding, full-page in the tab canvas, with nav back to the list.
 * Every field is reviewable as rendered content and editable in place;
 * markdown fields keep a live preview under the raw editor. Edits stay
 * local until "Save edits" is pressed.
 */
function FindingDetail({ section, engagement, onBack, onManageImages, onSaved, onDelete }) {
    const f = section.reportFinding;
    const images = Array.isArray(f.images) ? f.images : [];

    const fromFinding = () => ({
        title: f.title || "",
        severity: f.severity || "MEDIUM",
        reference: f.reference || "",
        description: f.description || "",
        reproductionSteps: f.reproductionSteps || "",
        impact: f.impact || "",
        recommendation: f.recommendation || "",
        tags: Array.isArray(f.tags) ? f.tags : [],
        affectedSystems: Array.isArray(f.affectedSystems) ? f.affectedSystems : [],
        scores: Array.isArray(f.scores) ? f.scores : [],
    });
    const [draft, setDraft] = useState(fromFinding);
    const [qaRunning, setQaRunning] = useState(false);
    const [qaError, setQaError] = useState("");

    // Re-run the AI review for this one finding; scans the last saved version.
    const rerunQa = async () => {
        setQaRunning(true);
        setQaError("");
        try {
            await runQaScan(f, engagement);
            await onSaved?.();
        } catch (err) {
            setQaError(err.message);
        } finally {
            setQaRunning(false);
        }
    };
    const [editorsOpen, setEditorsOpen] = useState({});
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const set = (k) => (v) => setDraft((d) => ({ ...d, [k]: v }));
    const changed = (k) => JSON.stringify(draft[k]) !== JSON.stringify(fromFinding()[k]);
    const dirty = Object.keys(draft).some(changed);
    const titleMissing = !draft.title.trim();

    const toggle = (key) => setEditorsOpen((o) => ({ ...o, [key]: !o[key] }));

    const save = async () => {
        setSaving(true);
        setError("");
        try {
            await api(`/sections/findings/${f.id}`, { method: "PUT", body: { ...draft, title: draft.title.trim() } });
            await onSaved?.();
            setEditorsOpen({});
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    const discard = () => {
        setDraft(fromFinding());
        setEditorsOpen({});
    };

    const back = () => {
        if (dirty && !window.confirm("You have unsaved edits. Leave and discard them?")) return;
        onBack();
    };

    // A section header: label, "edited" marker, and its open/close edit toggle.
    const sectionHead = (key, label, editLabel = "Edit") => (
        <div className="flex items-center justify-between gap-2 mb-1">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                {label}
                {changed(key) && <span className="ml-2 text-xs font-normal text-amber-600 dark:text-amber-400">edited</span>}
            </h3>
            <button
                onClick={() => toggle(key)}
                className="inline-flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400"
            >
                {editorsOpen[key]
                    ? <><X size={12} /> Close</>
                    : <>{editLabel === "Edit markdown" ? <Code size={12} /> : <Pencil size={12} />} {editLabel}</>}
            </button>
        </div>
    );

    const mdBlock = (key, label, hint) => (
        <div key={key}>
            {sectionHead(key, label, "Edit markdown")}
            {editorsOpen[key] && (
                <textarea
                    className={`${input} font-mono text-xs mb-2`}
                    rows={Math.min(16, Math.max(5, draft[key].split("\n").length + 1))}
                    value={draft[key]}
                    onChange={(e) => set(key)(e.target.value)}
                    placeholder={hint}
                    aria-label={`${label} markdown`}
                />
            )}
            <div className="text-sm text-gray-700 dark:text-gray-300">
                {draft[key].trim()
                    ? <Markdown remarkPlugins={[remarkGfm]} components={findingMd}>{draft[key]}</Markdown>
                    : <p className="italic text-gray-400 dark:text-gray-500">{hint}</p>}
            </div>
        </div>
    );

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <button onClick={back} className={secondary}><ArrowLeft size={14} /> Back to findings</button>
                <div className="flex flex-wrap items-center gap-2">
                    {dirty && <button onClick={discard} className={secondary} disabled={saving}>Discard changes</button>}
                    <button onClick={save} className={primary} disabled={!dirty || titleMissing || saving}
                        title={titleMissing ? "A finding needs a title" : undefined}>
                        {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Save edits
                    </button>
                    <button onClick={onManageImages} className={secondary}>
                        <ImagePlus size={14} /> {images.length ? `Manage evidence (${images.length})` : "Add screenshots"}
                    </button>
                    <button onClick={onDelete} className={dangerOutline} title="Delete finding">
                        <Trash2 size={14} /> Delete
                    </button>
                </div>
            </div>

            {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

            {f.qaResult && (
                <div className="bg-white dark:bg-gray-800 rounded-lg">
                    <QaResultSummary qa={f.qaResult} onRerun={rerunQa} rerunning={qaRunning} />
                    {qaError && <p className="px-3 pb-2 text-xs text-red-600 dark:text-red-400">Re-run failed: {qaError}</p>}
                </div>
            )}

            <div className={`${card} space-y-5`}>
                {/* Title, severity and reference: a heading when reviewing, inputs when editing. */}
                <div>
                    {editorsOpen.details ? (
                        <div className="space-y-3">
                            <div className="flex items-center justify-between gap-2">
                                <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                                    Details
                                    {(changed("title") || changed("severity") || changed("reference")) &&
                                        <span className="ml-2 text-xs font-normal text-amber-600 dark:text-amber-400">edited</span>}
                                </h3>
                                <button onClick={() => toggle("details")}
                                    className="inline-flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400">
                                    <X size={12} /> Close
                                </button>
                            </div>
                            <div className="flex flex-col md:flex-row gap-3">
                                <input className={`${input} md:flex-[3] text-lg font-semibold`} value={draft.title}
                                    onChange={(e) => set("title")(e.target.value)} placeholder="Finding title" aria-label="Title" required />
                                <select className={`${input} md:flex-1`} value={draft.severity}
                                    onChange={(e) => set("severity")(e.target.value)} aria-label="Severity">
                                    {SEVERITIES.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
                                </select>
                            </div>
                            <input className={input} value={draft.reference} onChange={(e) => set("reference")(e.target.value)}
                                placeholder="Reference (e.g. OWASP A03:2021, MITRE ATT&CK T1558.003, CVE-...)" aria-label="Reference" />
                            {titleMissing && <p className="text-xs text-red-600 dark:text-red-400">A finding needs a title.</p>}
                        </div>
                    ) : (
                        <div className="group">
                            <div className="flex flex-wrap items-center gap-3">
                                <span className={`px-2 py-0.5 rounded text-xs font-semibold ${SEVERITY_STYLES[draft.severity] || ""}`}>{draft.severity}</span>
                                <h2 className="text-xl font-semibold text-gray-900 dark:text-white flex-1">
                                    {draft.title || <span className="italic text-gray-400">Untitled finding</span>}
                                    {(changed("title") || changed("severity") || changed("reference")) &&
                                        <span className="ml-2 text-xs font-normal text-amber-600 dark:text-amber-400">edited</span>}
                                </h2>
                                <button onClick={() => toggle("details")}
                                    className="inline-flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400">
                                    <Pencil size={12} /> Edit details
                                </button>
                            </div>
                            {draft.reference
                                ? <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{draft.reference}</p>
                                : <p className="mt-1 text-sm italic text-gray-400 dark:text-gray-500">No reference.</p>}
                        </div>
                    )}
                </div>

                <div>
                    {sectionHead("scores", "Scoring")}
                    {editorsOpen.scores ? (
                        <ScoreEditor
                            scores={draft.scores}
                            onChange={set("scores")}
                            onApplySeverity={(label) => { const s = severityEnumFor(label); if (s) set("severity")(s); }}
                        />
                    ) : draft.scores.some((e) => e.score !== null && e.score !== undefined) ? (
                        <div className="space-y-1">
                            <div className="flex flex-wrap gap-2">
                                {draft.scores.map((e) => <ScoreChip key={e.system} entry={e} />)}
                            </div>
                            {draft.scores.filter((e) => e.vector || e.detail).map((e) => (
                                <p key={e.system} className="text-xs text-gray-400 dark:text-gray-500">
                                    <code className="break-all">{e.vector || e.detail}</code>
                                </p>
                            ))}
                        </div>
                    ) : (
                        <p className="text-sm italic text-gray-400 dark:text-gray-500">Not scored.</p>
                    )}
                </div>

                {MD_FIELDS.map(([key, label, hint]) => mdBlock(key, label, hint))}

                <div>
                    {sectionHead("affectedSystems", "Affected systems")}
                    {editorsOpen.affectedSystems ? (
                        <ChipEditor values={draft.affectedSystems} onChange={set("affectedSystems")}
                            placeholder="Add a system, Enter"
                            chipClass="bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200" />
                    ) : draft.affectedSystems.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                            {draft.affectedSystems.map((a) => (
                                <span key={a} className="px-2 py-0.5 rounded text-xs bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200">{a}</span>
                            ))}
                        </div>
                    ) : (
                        <p className="text-sm italic text-gray-400 dark:text-gray-500">No affected systems listed.</p>
                    )}
                </div>

                <div>
                    {sectionHead("tags", "Tags")}
                    {editorsOpen.tags ? (
                        <ChipEditor values={draft.tags} onChange={set("tags")}
                            placeholder="Add a tag, Enter"
                            chipClass="bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300" />
                    ) : draft.tags.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                            {draft.tags.map((t) => (
                                <span key={t} className="px-2 py-0.5 rounded text-xs bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300">#{t}</span>
                            ))}
                        </div>
                    ) : (
                        <p className="text-sm italic text-gray-400 dark:text-gray-500">No tags.</p>
                    )}
                </div>

                <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                        <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Evidence</h3>
                        <button onClick={onManageImages}
                            className="inline-flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400">
                            <ImagePlus size={12} /> Manage
                        </button>
                    </div>
                    {images.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {images.map((img) => (
                                <figure key={img.id} className="rounded border border-gray-200 dark:border-gray-700 overflow-hidden">
                                    <img src={`data:${img.mimeType};base64,${img.imageData}`} alt={img.title} className="w-full" />
                                    <figcaption className="px-3 py-2 text-xs text-gray-600 dark:text-gray-400">
                                        <span className="font-medium text-gray-800 dark:text-gray-200">{img.title}</span>
                                        {img.caption && <> — {img.caption}</>}
                                    </figcaption>
                                </figure>
                            ))}
                        </div>
                    ) : (
                        <p className="text-sm italic text-gray-400 dark:text-gray-500">No screenshots or evidence attached. Saved immediately, separate from text edits.</p>
                    )}
                </div>

                <p className="inline-flex flex-wrap items-center gap-1 text-xs text-gray-400 dark:text-gray-500 border-t border-gray-100 dark:border-gray-700 pt-3 w-full">
                    Created {formatDate(f.createdAt)}{f.createdBy && <> by <User size={12} /> <span className="font-medium text-gray-500 dark:text-gray-400">{f.createdBy}</span></>} · Last saved {formatDate(f.updatedAt)}
                </p>
            </div>

            <button onClick={back} className={secondary}><ArrowLeft size={14} /> Back to findings</button>
        </div>
    );
}

function RoeTab({ engagement }) {
    return (
        <div className={card}>
            <h2 className="font-medium text-gray-900 dark:text-white mb-2">Rules of engagement</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">Authorisation, testing windows and restrictions for this engagement.</p>
            <Link to={`/engagements/${engagement.id}/roe`} className={secondary}><Shield size={14} /> Open rules of engagement</Link>
        </div>
    );
}

function ReportTab({ engagement, report, onReportCreated }) {
    const [busy, setBusy] = useState(false);
    const [pdfUrl, setPdfUrl] = useState(null);
    const [error, setError] = useState("");

    const start = async () => {
        setBusy(true);
        try { await ensureReport(engagement, report); await onReportCreated(); } catch (err) { setError(err.message); } finally { setBusy(false); }
    };

    const generate = async () => {
        setBusy(true);
        setError("");
        try {
            const { url } = await api(`/reports/${report.id}/generate-pdf`, { method: "POST", body: { reportId: report.id } });
            const res = await fetch(`${API}/reports/pdf/${url.split("/").pop()}`, { headers: authHeaders() });
            if (!res.ok) throw new Error(`The PDF was generated but could not be downloaded (${res.status})`);
            setPdfUrl(URL.createObjectURL(await res.blob()));
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    };

    if (!report) {
        return (
            <div className={card}>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">No report yet.</p>
                <button onClick={start} disabled={busy} className={primary}><FileText size={14} /> Start the report</button>
                {error && <p className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p>}
            </div>
        );
    }

    return (
        <div className={`${card} space-y-3`}>
            <h2 className="font-medium text-gray-900 dark:text-white">{report.title}</h2>
            <div className="flex flex-wrap gap-2">
                <button onClick={generate} disabled={busy} className={primary}>
                    {busy ? <Loader2 size={14} className="animate-spin" /> : <FileText size={14} />} Generate PDF
                </button>
                <Link to={`/report-writer/${report.id}`} className={secondary}><Pencil size={14} /> Edit in the Report Writer</Link>
            </div>
            {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
            {pdfUrl && (
                <div className="space-y-2">
                    <a href={pdfUrl} download={`${report.title}.pdf`} className="text-sm text-indigo-600 dark:text-indigo-400 underline">Download the PDF</a>
                    <iframe title="Report PDF" src={pdfUrl} className="w-full h-[70vh] rounded border border-gray-200 dark:border-gray-700" />
                </div>
            )}
        </div>
    );
}

export default EngagementHome;
