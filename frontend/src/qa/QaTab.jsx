import { AlertTriangle, ChevronDown, ChevronRight, ExternalLink, Loader2, Play, Sparkles, User, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { API, authHeaders } from "../assistant/api";
import { ScoreBadge } from "./QaResultSummary";
import { CATEGORIES, ISSUE_DOT, issueCount, qaApi as api, runQaScan } from "./shared";

/**
 * AI quality review of an engagement's findings: run a scan on one finding or
 * all of them, see a 1-100 score per finding against a threshold, expand the
 * issues by category, and open any issue in a detail panel with recommended
 * fixes. The whole tab is disabled when no LLM is configured.
 */

const SEVERITY_STYLES = {
    CRITICAL: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
    HIGH: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300",
    MEDIUM: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300",
    LOW: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
};

const card = "bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700";
const button = "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed";
const primary = `${button} bg-indigo-600 text-white hover:bg-indigo-700`;
const secondary = `${button} border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700`;

export default function QaTab({ engagement, report }) {
    const [, setSearchParams] = useSearchParams();
    const [status, setStatus] = useState(null); // null = loading, else { enabled, model }
    const [rows, setRows] = useState([]); // [{ sectionId, finding }]
    const [qa, setQa] = useState({}); // findingId -> { overallScore, result, model, analyzedAt }
    const [running, setRunning] = useState({}); // findingId -> true
    const [errors, setErrors] = useState({}); // findingId -> message
    const [expanded, setExpanded] = useState({}); // findingId -> bool
    const [selected, setSelected] = useState(null); // { findingId, sectionId, findingTitle, category, issue }
    const [threshold, setThreshold] = useState(80);
    const [runAll, setRunAll] = useState(null); // { done, total }
    const [loading, setLoading] = useState(true);
    const alive = useRef(true);
    // Reset on every mount: StrictMode mounts, unmounts, and mounts again in
    // dev, and a guard left false would swallow all state updates forever.
    useEffect(() => {
        alive.current = true;
        return () => { alive.current = false; };
    }, []);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const [st, sections, thresholdSetting] = await Promise.all([
                fetch(`${API}/ai/qa/status`, { headers: authHeaders() })
                    .then((r) => (r.ok ? r.json() : { enabled: false, model: null }))
                    .catch(() => ({ enabled: false, model: null })),
                report ? api(`/reports/${report.id}/sections`) : Promise.resolve([]),
                api("/settings/qaThreshold").catch(() => ({ value: 80 })),
            ]);
            if (!alive.current) return;
            setStatus(st);
            setThreshold(Number(thresholdSetting.value) || 80);
            const findings = sections
                .filter((s) => s.type === "FINDING" && s.reportFinding)
                .sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
            setRows(findings.map((s) => ({ sectionId: s.id, finding: s.reportFinding })));
            setQa(Object.fromEntries(findings.filter((s) => s.reportFinding.qaResult).map((s) => [s.reportFinding.id, s.reportFinding.qaResult])));
        } finally {
            if (alive.current) setLoading(false);
        }
    }, [report]);
    useEffect(() => { load().catch(() => alive.current && setLoading(false)); }, [load]);

    const enabled = !!status?.enabled;

    const runOne = useCallback(async ({ finding }) => {
        setRunning((m) => ({ ...m, [finding.id]: true }));
        setErrors((m) => ({ ...m, [finding.id]: undefined }));
        try {
            const saved = await runQaScan(finding, engagement);
            if (!alive.current) return;
            setQa((m) => ({ ...m, [finding.id]: saved }));
            if (issueCount(saved) > 0) setExpanded((m) => ({ ...m, [finding.id]: true }));
        } catch (err) {
            if (alive.current) setErrors((m) => ({ ...m, [finding.id]: err.message }));
        } finally {
            if (alive.current) setRunning((m) => ({ ...m, [finding.id]: false }));
        }
    }, [engagement]);

    const runEverything = async () => {
        setRunAll({ done: 0, total: rows.length });
        // Two at a time: kind to the LLM API, still fast enough for a report's worth.
        const queue = [...rows];
        const worker = async () => {
            for (let row = queue.shift(); row; row = queue.shift()) {
                await runOne(row);
                if (!alive.current) return;
                setRunAll((p) => (p ? { ...p, done: p.done + 1 } : p));
            }
        };
        await Promise.all([worker(), worker()]);
        if (alive.current) setRunAll(null);
    };

    const openFinding = (sectionId) => setSearchParams({ tab: "findings", finding: sectionId });

    if (loading) {
        return <div className="flex justify-center py-12"><Loader2 className="animate-spin text-gray-400" size={24} /></div>;
    }

    const busy = Object.values(running).some(Boolean);

    return (
        <div className="space-y-4">
            {!enabled && (
                <div className="flex items-start gap-3 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-900/20 p-4">
                    <AlertTriangle className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" size={18} />
                    <div>
                        <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">AI quality review needs a connected LLM</p>
                        <p className="text-sm text-amber-700 dark:text-amber-400">Configure Nebula's AI provider (API key or Ollama) to enable scanning. The tab stays read-only until then.</p>
                    </div>
                </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
                <button onClick={runEverything} className={primary} disabled={!enabled || busy || rows.length === 0}>
                    {runAll ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                    {runAll ? `Scanning ${Math.min(runAll.done + 1, runAll.total)}/${runAll.total}…` : "Run full check"}
                </button>
                <span className="text-sm text-gray-600 dark:text-gray-300" title="Change under System Admin → Settings → Quality Review">
                    Pass threshold: <span className="font-semibold">{threshold}</span>
                    <span className="text-xs text-gray-400 dark:text-gray-500"> · set in System Admin</span>
                </span>
                {status?.model && enabled && <span className="text-xs text-gray-400 dark:text-gray-500">Model: {status.model}</span>}
            </div>

            {rows.length === 0 ? (
                <div className={`${card} p-8 text-center text-sm text-gray-500 dark:text-gray-400`}>
                    No findings to review yet. Write findings up in the Findings tab first.
                </div>
            ) : (
                <div className={selected ? "grid gap-4 items-start lg:grid-cols-[minmax(0,1fr)_380px]" : ""}>
                    <ul className="space-y-2">
                        {rows.map((row) => {
                            const f = row.finding;
                            const r = qa[f.id];
                            const issues = issueCount(r);
                            const isOpen = !!expanded[f.id];
                            const isRunning = !!running[f.id];
                            return (
                                <li key={f.id} className={`${card} p-4`}>
                                    <div className="flex items-center gap-3">
                                        <button
                                            onClick={() => setExpanded((m) => ({ ...m, [f.id]: !isOpen }))}
                                            disabled={!r}
                                            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 disabled:opacity-30"
                                            aria-label={isOpen ? `Collapse ${f.title}` : `Expand ${f.title}`}
                                        >
                                            {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                                        </button>
                                        <span className={`px-2 py-0.5 rounded text-xs font-semibold ${SEVERITY_STYLES[f.severity] || ""}`}>{f.severity}</span>
                                        <button onClick={() => openFinding(row.sectionId)} className="min-w-0 flex-1 text-left text-sm font-medium text-gray-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400 truncate" title={f.title}>
                                            {f.title}
                                        </button>
                                        {f.createdBy && (
                                            <span className="inline-flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap" title={`Responsible operator: ${f.createdBy}`}>
                                                <User size={12} /> {f.createdBy}
                                            </span>
                                        )}
                                        <ScoreBadge score={r?.overallScore ?? null} threshold={threshold} />
                                        {r && (
                                            <span className="text-xs text-gray-400 dark:text-gray-500 whitespace-nowrap">
                                                {issues === 0 ? "no issues" : `${issues} issue${issues === 1 ? "" : "s"}`}
                                            </span>
                                        )}
                                        <button onClick={() => runOne(row)} className={secondary} disabled={!enabled || isRunning} title={r ? "Re-run check" : "Run check"}>
                                            {isRunning ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
                                            {r ? "Re-run" : "Run"}
                                        </button>
                                    </div>
                                    {errors[f.id] && <p className="mt-2 ml-7 text-xs text-red-600 dark:text-red-400">Analysis failed: {errors[f.id]} — try again.</p>}

                                    {isOpen && r && (
                                        <div className="mt-3 ml-7 space-y-3">
                                            {CATEGORIES.map(([key, label]) => {
                                                const cat = r.result?.categories?.[key];
                                                if (!cat) return null;
                                                return (
                                                    <div key={key}>
                                                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                                                            {label} <span className={cat.score >= threshold ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}>{cat.score}/100</span>
                                                        </p>
                                                        {cat.issues.length === 0 ? (
                                                            <p className="text-xs italic text-gray-400 dark:text-gray-500 mt-1">No issues.</p>
                                                        ) : (
                                                            <ul className="mt-1 space-y-1">
                                                                {cat.issues.map((issue, i) => {
                                                                    const isSelected = selected?.findingId === f.id && selected?.category === key && selected?.issue === issue;
                                                                    return (
                                                                        <li key={i}>
                                                                            <button
                                                                                onClick={() => setSelected({ findingId: f.id, sectionId: row.sectionId, findingTitle: f.title, category: label, issue })}
                                                                                className={`flex w-full items-center gap-2 rounded px-2 py-1 text-left text-sm ${isSelected
                                                                                    ? "bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300"
                                                                                    : "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50"}`}
                                                                            >
                                                                                <span className={`h-2 w-2 shrink-0 rounded-full ${ISSUE_DOT[issue.severity] || ISSUE_DOT.medium}`} />
                                                                                <span className="truncate">{issue.title}</span>
                                                                            </button>
                                                                        </li>
                                                                    );
                                                                })}
                                                            </ul>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                            <p className="text-xs text-gray-400 dark:text-gray-500">
                                                Last scanned {new Date(r.analyzedAt).toLocaleString()}{r.model ? ` · ${r.model}` : ""}{r.result?.redacted ? " · command strings were redacted for this review" : ""}
                                            </p>
                                        </div>
                                    )}
                                </li>
                            );
                        })}
                    </ul>

                    {selected && (
                        <aside className={`${card} p-4 lg:sticky lg:top-4 space-y-3`} aria-label="Issue detail">
                            <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                    <p className="text-xs text-gray-400 dark:text-gray-500">{selected.category}</p>
                                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white">{selected.issue.title}</h3>
                                </div>
                                <button onClick={() => setSelected(null)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200" aria-label="Close issue detail">
                                    <X size={16} />
                                </button>
                            </div>
                            <p className="inline-flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                                <span className={`h-2 w-2 rounded-full ${ISSUE_DOT[selected.issue.severity] || ISSUE_DOT.medium}`} />
                                {selected.issue.severity} · {selected.findingTitle}
                            </p>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-1">What's wrong</p>
                                <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{selected.issue.description || "No detail provided."}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-1">Recommended fix</p>
                                <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{selected.issue.recommendation || "No recommendation provided."}</p>
                            </div>
                            <button onClick={() => openFinding(selected.sectionId)} className={`${secondary} w-full justify-center`}>
                                <ExternalLink size={14} /> Open finding to fix
                            </button>
                        </aside>
                    )}
                </div>
            )}
        </div>
    );
}
