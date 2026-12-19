import { Plus, X } from "lucide-react";
import { SCORING_SYSTEMS, finaliseScore } from "./index";

const input = "w-full rounded-lg border border-gray-300 dark:border-gray-600 px-2 py-1.5 text-xs bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100";

const SCORE_SEVERITY_STYLES = {
    critical: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
    high: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300",
    medium: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300",
    low: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
    note: "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300",
    none: "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300",
};

export function ScoreChip({ entry }) {
    if (entry.score === null || entry.score === undefined) return null;
    const style = SCORE_SEVERITY_STYLES[String(entry.severity || "").toLowerCase()] || SCORE_SEVERITY_STYLES.note;
    return (
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold ${style}`}>
            {entry.label} {entry.score} · {entry.severity}{entry.overridden && <span className="font-normal opacity-75">(overridden)</span>}
        </span>
    );
}

/**
 * Interactive score calculators: pick each metric, the score computes
 * live, and the final number can be overridden. Changes go through
 * finaliseScore so every entry always carries its final score and severity.
 */
export default function ScoreEditor({ scores, onChange, onApplySeverity }) {
    const update = (i, patch) => onChange(scores.map((e, j) => (j === i ? finaliseScore({ ...e, ...patch }) : e)));
    const remove = (i) => onChange(scores.filter((_, j) => j !== i));
    const add = (systemKey) => onChange([...scores, finaliseScore({ system: systemKey, inputs: {}, overridden: false, overrideScore: null })]);

    const missing = Object.values(SCORING_SYSTEMS).filter((s) => !scores.some((e) => e.system === s.key));

    return (
        <div className="space-y-3">
            {scores.map((entry, i) => {
                const system = SCORING_SYSTEMS[entry.system];
                if (!system) return null;
                const groups = [...new Set(system.fields.map((f) => f.group).filter(Boolean))];
                const fieldSelect = (f) => (
                    <label key={f.key} className="block">
                        <span className="block text-xs text-gray-500 dark:text-gray-400 mb-0.5">{f.label}</span>
                        <select
                            className={input}
                            value={entry.inputs?.[f.key] ?? ""}
                            onChange={(e) => update(i, { inputs: { ...entry.inputs, [f.key]: e.target.value } })}
                        >
                            <option value="">—</option>
                            {f.options.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
                        </select>
                    </label>
                );
                return (
                    <div key={entry.system} className="rounded-lg border border-gray-200 dark:border-gray-700 p-3 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-gray-900 dark:text-white">{system.label}</span>
                            <button onClick={() => remove(i)} aria-label={`Remove ${system.label} score`}
                                className="text-gray-400 hover:text-red-600 dark:hover:text-red-400"><X size={14} /></button>
                        </div>

                        {groups.length > 0 ? groups.map((g) => (
                            <div key={g}>
                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 dark:text-gray-500 mb-1">{g}</p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                                    {system.fields.filter((f) => f.group === g).map(fieldSelect)}
                                </div>
                            </div>
                        )) : (
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">{system.fields.map(fieldSelect)}</div>
                        )}

                        <div className="flex flex-wrap items-center gap-3 pt-1 border-t border-gray-100 dark:border-gray-700">
                            {entry.computed !== null && entry.computed !== undefined ? (
                                <span className="text-sm text-gray-700 dark:text-gray-300">
                                    Computed: <span className="font-semibold">{entry.computed}</span>
                                </span>
                            ) : (
                                <span className="text-sm italic text-gray-400">Select every metric to compute.</span>
                            )}
                            <label className="inline-flex items-center gap-1.5 text-sm text-gray-700 dark:text-gray-300">
                                <input type="checkbox" checked={!!entry.overridden}
                                    onChange={(e) => update(i, { overridden: e.target.checked, overrideScore: e.target.checked ? (entry.score ?? "") : null })} />
                                Override
                            </label>
                            {entry.overridden && (
                                <input type="number" min="0" max={system.maxScore} step="0.1"
                                    className={`${input} !w-20`} value={entry.overrideScore ?? ""}
                                    onChange={(e) => update(i, { overrideScore: e.target.value })}
                                    aria-label={`${system.label} override score`} />
                            )}
                            <ScoreChip entry={entry} />
                            {entry.detail && <span className="text-xs text-gray-400 dark:text-gray-500">{entry.detail}</span>}
                            {entry.vector && <code className="text-xs text-gray-400 dark:text-gray-500 break-all">{entry.vector}</code>}
                            {onApplySeverity && entry.severity && (
                                <button onClick={() => onApplySeverity(entry.severity)}
                                    className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline">
                                    Use as finding severity
                                </button>
                            )}
                        </div>
                    </div>
                );
            })}

            {missing.length > 0 && (
                <div className="flex flex-wrap gap-2">
                    {missing.map((s) => (
                        <button key={s.key} onClick={() => add(s.key)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-dashed border-gray-300 dark:border-gray-600 text-xs text-gray-600 dark:text-gray-300 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-400">
                            <Plus size={12} /> {s.label}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
