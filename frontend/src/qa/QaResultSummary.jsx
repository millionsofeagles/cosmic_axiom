import { ChevronDown, ChevronRight, Loader2, RefreshCw, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { API, authHeaders } from "../assistant/api";
import { CATEGORIES, ISSUE_DOT, issueCount } from "./shared";

export function ScoreBadge({ score, threshold }) {
    if (score === null || score === undefined) {
        return <span className="px-2 py-0.5 rounded text-xs font-semibold bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400">not scanned</span>;
    }
    const pass = score >= threshold;
    return (
        <span className={`px-2 py-0.5 rounded text-xs font-bold ${pass
            ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300"
            : "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300"}`}>
            {score}/100
        </span>
    );
}

/**
 * A finding's last quality-review result as a collapsible row: overall score
 * and issue count in the header, the three categories with their issues when
 * open, and each issue expanding in place to its breakdown and recommended
 * fix. Used on the finding editor page; the QA tab renders its own richer
 * table around the same pieces.
 */
export default function QaResultSummary({ qa, defaultThreshold = 80, onRerun, rerunning = false }) {
    const [open, setOpen] = useState(false);
    const [openIssue, setOpenIssue] = useState(null); // "category-index"
    const [threshold, setThreshold] = useState(defaultThreshold);
    const [enabled, setEnabled] = useState(false); // LLM connected, for the re-run button

    useEffect(() => {
        let alive = true;
        fetch(`${API}/settings/qaThreshold`, { headers: authHeaders() })
            .then((r) => (r.ok ? r.json() : null))
            .then((d) => { if (alive && d) setThreshold(Number(d.value) || defaultThreshold); })
            .catch(() => { /* keep the default */ });
        if (onRerun) {
            fetch(`${API}/ai/qa/status`, { headers: authHeaders() })
                .then((r) => (r.ok ? r.json() : { enabled: false }))
                .then((d) => { if (alive) setEnabled(!!d.enabled); })
                .catch(() => { /* stays disabled */ });
        }
        return () => { alive = false; };
    }, [defaultThreshold, onRerun]);

    if (!qa) return null;
    const issues = issueCount(qa);

    return (
        <div className="rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
                <button
                    onClick={() => setOpen((o) => !o)}
                    className="flex min-w-0 flex-1 items-center gap-3 p-3 text-left hover:bg-gray-50 dark:hover:bg-gray-700/50 rounded-lg"
                    aria-expanded={open}
                >
                    {open ? <ChevronDown size={16} className="text-gray-400 shrink-0" /> : <ChevronRight size={16} className="text-gray-400 shrink-0" />}
                    <Sparkles size={14} className="text-indigo-500 dark:text-indigo-400 shrink-0" />
                    <span className="text-sm font-medium text-gray-900 dark:text-white">Quality review</span>
                    <ScoreBadge score={qa.overallScore} threshold={threshold} />
                    <span className="text-xs text-gray-400 dark:text-gray-500">
                        {issues === 0 ? "no issues" : `${issues} issue${issues === 1 ? "" : "s"}`}
                    </span>
                    <span className="ml-auto text-xs text-gray-400 dark:text-gray-500 whitespace-nowrap">
                        {new Date(qa.analyzedAt).toLocaleString()}
                    </span>
                </button>
                {onRerun && (
                    <button
                        onClick={onRerun}
                        disabled={!enabled || rerunning}
                        className="mr-3 inline-flex shrink-0 items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
                        title={enabled ? "Scans the last saved version of this finding" : "AI quality review needs a connected LLM"}
                    >
                        {rerunning ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />} Re-run
                    </button>
                )}
            </div>

            {open && (
                <div className="px-3 pb-3 ml-7 space-y-3">
                    {CATEGORIES.map(([key, label]) => {
                        const cat = qa.result?.categories?.[key];
                        if (!cat) return null;
                        return (
                            <div key={key}>
                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                                    {label}{" "}
                                    <span className={cat.score >= threshold ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}>
                                        {cat.score}/100
                                    </span>
                                </p>
                                {cat.issues.length === 0 ? (
                                    <p className="text-xs italic text-gray-400 dark:text-gray-500 mt-1">No issues.</p>
                                ) : (
                                    <ul className="mt-1 space-y-1">
                                        {cat.issues.map((issue, i) => {
                                            const id = `${key}-${i}`;
                                            const expanded = openIssue === id;
                                            return (
                                                <li key={id}>
                                                    <button
                                                        onClick={() => setOpenIssue(expanded ? null : id)}
                                                        className={`flex w-full items-center gap-2 rounded px-2 py-1 text-left text-sm ${expanded
                                                            ? "bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300"
                                                            : "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50"}`}
                                                        aria-expanded={expanded}
                                                    >
                                                        <span className={`h-2 w-2 shrink-0 rounded-full ${ISSUE_DOT[issue.severity] || ISSUE_DOT.medium}`} />
                                                        <span className="min-w-0 truncate">{issue.title}</span>
                                                    </button>
                                                    {expanded && (
                                                        <div className="ml-6 mt-1 mb-2 space-y-2 rounded border-l-2 border-indigo-200 dark:border-indigo-800 pl-3">
                                                            <div>
                                                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">What's wrong</p>
                                                                <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{issue.description || "No detail provided."}</p>
                                                            </div>
                                                            <div>
                                                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Recommended fix</p>
                                                                <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{issue.recommendation || "No recommendation provided."}</p>
                                                            </div>
                                                        </div>
                                                    )}
                                                </li>
                                            );
                                        })}
                                    </ul>
                                )}
                            </div>
                        );
                    })}
                    {qa.model && (
                        <p className="text-xs text-gray-400 dark:text-gray-500">
                            Scanned by {qa.model}{qa.result?.redacted ? " · command strings were redacted for this review" : ""}
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}
