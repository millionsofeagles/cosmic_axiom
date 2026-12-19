/** Pieces shared between the QA tab and the finding editor's review summary. */
import { API, authHeaders } from "../assistant/api";

export async function qaApi(path, { method = "GET", body } = {}) {
    const res = await fetch(`${API}${path}`, {
        method,
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!res.ok) {
        let message = `Request failed (${res.status})`;
        try { message = (await res.json()).error || message; } catch { /* keep default */ }
        throw new Error(message);
    }
    return res.json();
}

/** Analyze one finding and persist the result; resolves to the saved QA record. */
export async function runQaScan(finding, engagement) {
    const { result, model } = await qaApi("/ai/qa/finding", {
        method: "POST",
        body: {
            finding: {
                title: finding.title,
                severity: finding.severity,
                description: finding.description,
                reproductionSteps: finding.reproductionSteps,
                impact: finding.impact,
                recommendation: finding.recommendation,
                affectedSystems: finding.affectedSystems,
                tags: finding.tags,
                reference: finding.reference,
                scores: finding.scores,
            },
            engagement: { name: engagement?.name, type: engagement?.type },
        },
    });
    return qaApi(`/sections/findings/${finding.id}/qa`, {
        method: "PUT",
        body: { overallScore: result.overallScore, result, model },
    });
}

export const CATEGORIES = [
    ["completeness", "Documentation completeness"],
    ["technical", "Technical check"],
    ["grammar", "Grammar & language"],
];

export const ISSUE_DOT = {
    high: "bg-red-500",
    medium: "bg-amber-500",
    low: "bg-blue-500",
};

export const issueCount = (qa) => CATEGORIES.reduce((n, [key]) => n + (qa?.result?.categories?.[key]?.issues?.length || 0), 0);
