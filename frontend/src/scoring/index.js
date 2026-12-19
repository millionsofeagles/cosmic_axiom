/**
 * Finding risk scoring: each system declares its input fields and computes a
 * score from them. A saved score entry denormalises the
 * result ({ system, label, inputs, computed, score, overridden, severity,
 * vector }) so the backend and report pipeline never re-run the math.
 */

// --- CVSS 3.1 (spec: https://www.first.org/cvss/v3.1/specification-document) ---

const CVSS_FIELDS = [
    { key: "AV", label: "Attack Vector", options: [
        { key: "N", label: "Network" }, { key: "A", label: "Adjacent" },
        { key: "L", label: "Local" }, { key: "P", label: "Physical" },
    ] },
    { key: "AC", label: "Attack Complexity", options: [
        { key: "L", label: "Low" }, { key: "H", label: "High" },
    ] },
    { key: "PR", label: "Privileges Required", options: [
        { key: "N", label: "None" }, { key: "L", label: "Low" }, { key: "H", label: "High" },
    ] },
    { key: "UI", label: "User Interaction", options: [
        { key: "N", label: "None" }, { key: "R", label: "Required" },
    ] },
    { key: "S", label: "Scope", options: [
        { key: "U", label: "Unchanged" }, { key: "C", label: "Changed" },
    ] },
    { key: "C", label: "Confidentiality", options: [
        { key: "H", label: "High" }, { key: "L", label: "Low" }, { key: "N", label: "None" },
    ] },
    { key: "I", label: "Integrity", options: [
        { key: "H", label: "High" }, { key: "L", label: "Low" }, { key: "N", label: "None" },
    ] },
    { key: "A", label: "Availability", options: [
        { key: "H", label: "High" }, { key: "L", label: "Low" }, { key: "N", label: "None" },
    ] },
];

const CVSS_WEIGHTS = {
    AV: { N: 0.85, A: 0.62, L: 0.55, P: 0.2 },
    AC: { L: 0.77, H: 0.44 },
    PR: { U: { N: 0.85, L: 0.62, H: 0.27 }, C: { N: 0.85, L: 0.68, H: 0.5 } },
    UI: { N: 0.85, R: 0.62 },
    CIA: { H: 0.56, L: 0.22, N: 0 },
};

// CVSS 3.1 Roundup: smallest number, to one decimal, >= its input.
function roundup(value) {
    const i = Math.round(value * 100000);
    return i % 10000 === 0 ? i / 100000 : (Math.floor(i / 10000) + 1) / 10;
}

export function cvssSeverity(score) {
    if (score <= 0) return "None";
    if (score <= 3.9) return "Low";
    if (score <= 6.9) return "Medium";
    if (score <= 8.9) return "High";
    return "Critical";
}

function computeCvss(inputs) {
    if (CVSS_FIELDS.some((f) => !inputs[f.key])) return null;
    const scopeChanged = inputs.S === "C";
    const iss = 1
        - (1 - CVSS_WEIGHTS.CIA[inputs.C])
        * (1 - CVSS_WEIGHTS.CIA[inputs.I])
        * (1 - CVSS_WEIGHTS.CIA[inputs.A]);
    const impact = scopeChanged
        ? 7.52 * (iss - 0.029) - 3.25 * Math.pow(iss - 0.02, 15)
        : 6.42 * iss;
    const exploitability = 8.22
        * CVSS_WEIGHTS.AV[inputs.AV]
        * CVSS_WEIGHTS.AC[inputs.AC]
        * CVSS_WEIGHTS.PR[scopeChanged ? "C" : "U"][inputs.PR]
        * CVSS_WEIGHTS.UI[inputs.UI];
    const score = impact <= 0 ? 0 : roundup(Math.min(scopeChanged ? 1.08 * (impact + exploitability) : impact + exploitability, 10));
    const vector = `CVSS:3.1/${CVSS_FIELDS.map((f) => `${f.key}:${inputs[f.key]}`).join("/")}`;
    return { score, severity: cvssSeverity(score), vector };
}

// --- OWASP Risk Rating (https://owasp.org/www-community/OWASP_Risk_Rating_Methodology) ---

const owaspOpts = (pairs) => pairs.map(([weight, label], i) => ({ key: `${i}`, weight, label: `${label} (${weight})` }));

const OWASP_FIELDS = [
    // Likelihood: threat agent
    { key: "skillLevel", label: "Skill Level", group: "likelihood", options: owaspOpts([[1, "No technical skills"], [3, "Some technical skills"], [5, "Advanced computer user"], [6, "Network and programming skills"], [9, "Security penetration skills"]]) },
    { key: "motive", label: "Motive", group: "likelihood", options: owaspOpts([[1, "Low or no reward"], [4, "Possible reward"], [9, "High reward"]]) },
    { key: "opportunity", label: "Opportunity", group: "likelihood", options: owaspOpts([[0, "Full access or expensive resources required"], [4, "Special access or resources required"], [7, "Some access or resources required"], [9, "No access or resources required"]]) },
    { key: "size", label: "Size", group: "likelihood", options: owaspOpts([[2, "Developers or system administrators"], [4, "Intranet users"], [5, "Partners"], [6, "Authenticated users"], [9, "Anonymous internet users"]]) },
    // Likelihood: vulnerability
    { key: "easeOfDiscovery", label: "Ease of Discovery", group: "likelihood", options: owaspOpts([[1, "Practically impossible"], [3, "Difficult"], [7, "Easy"], [9, "Automated tools available"]]) },
    { key: "easeOfExploit", label: "Ease of Exploit", group: "likelihood", options: owaspOpts([[1, "Theoretical"], [3, "Difficult"], [5, "Easy"], [9, "Automated tools available"]]) },
    { key: "awareness", label: "Awareness", group: "likelihood", options: owaspOpts([[1, "Unknown"], [4, "Hidden"], [6, "Obvious"], [9, "Public knowledge"]]) },
    { key: "intrusionDetection", label: "Intrusion Detection", group: "likelihood", options: owaspOpts([[1, "Active detection in application"], [3, "Logged and reviewed"], [8, "Logged without review"], [9, "Not logged"]]) },
    // Impact: technical
    { key: "lossOfConfidentiality", label: "Loss of Confidentiality", group: "impact", options: owaspOpts([[2, "Minimal non-sensitive data disclosed"], [6, "Minimal critical data disclosed"], [6, "Extensive non-sensitive data disclosed"], [7, "Extensive critical data disclosed"], [9, "All data disclosed"]]) },
    { key: "lossOfIntegrity", label: "Loss of Integrity", group: "impact", options: owaspOpts([[1, "Minimal slightly corrupt data"], [3, "Minimal seriously corrupt data"], [5, "Extensive slightly corrupt data"], [7, "Extensive seriously corrupt data"], [9, "All data totally corrupt"]]) },
    { key: "lossOfAvailability", label: "Loss of Availability", group: "impact", options: owaspOpts([[1, "Minimal secondary services interrupted"], [5, "Minimal primary services interrupted"], [5, "Extensive secondary services interrupted"], [7, "Extensive primary services interrupted"], [9, "All services completely lost"]]) },
    { key: "lossOfAccountability", label: "Loss of Accountability", group: "impact", options: owaspOpts([[1, "Fully traceable"], [7, "Possibly traceable"], [9, "Completely anonymous"]]) },
    // Impact: business
    { key: "financialDamage", label: "Financial Damage", group: "impact", options: owaspOpts([[1, "Less than the cost to fix"], [3, "Minor effect on annual profit"], [7, "Significant effect on annual profit"], [9, "Bankruptcy"]]) },
    { key: "reputationDamage", label: "Reputation Damage", group: "impact", options: owaspOpts([[1, "Minimal damage"], [4, "Loss of major accounts"], [5, "Loss of goodwill"], [9, "Brand damage"]]) },
    { key: "nonCompliance", label: "Non-Compliance", group: "impact", options: owaspOpts([[2, "Minor violation"], [5, "Clear violation"], [7, "High-profile violation"]]) },
    { key: "privacyViolation", label: "Privacy Violation", group: "impact", options: owaspOpts([[3, "One individual"], [5, "Hundreds of people"], [7, "Thousands of people"], [9, "Millions of people"]]) },
];

const owaspLevel = (n) => (n < 3 ? "LOW" : n < 6 ? "MEDIUM" : "HIGH");

// Overall severity: the OWASP likelihood x impact matrix.
const OWASP_MATRIX = {
    LOW: { LOW: "Note", MEDIUM: "Low", HIGH: "Medium" },        // impact LOW
    MEDIUM: { LOW: "Low", MEDIUM: "Medium", HIGH: "High" },     // impact MEDIUM
    HIGH: { LOW: "Medium", MEDIUM: "High", HIGH: "Critical" },  // impact HIGH
};

export function owaspSeverity(score) {
    if (score < 3) return "Low";
    if (score < 6) return "Medium";
    return "High";
}

function computeOwasp(inputs) {
    if (OWASP_FIELDS.some((f) => inputs[f.key] === undefined || inputs[f.key] === "")) return null;
    const weightOf = (f) => f.options.find((o) => o.key === inputs[f.key])?.weight ?? 0;
    const avg = (group) => {
        const fields = OWASP_FIELDS.filter((f) => f.group === group);
        return fields.reduce((sum, f) => sum + weightOf(f), 0) / fields.length;
    };
    const likelihood = avg("likelihood");
    const impact = avg("impact");
    const severity = OWASP_MATRIX[owaspLevel(impact)][owaspLevel(likelihood)];
    const score = Math.round(((likelihood + impact) / 2) * 10) / 10;
    return {
        score,
        severity,
        vector: null,
        detail: `Likelihood ${likelihood.toFixed(1)} (${owaspLevel(likelihood)}) × Impact ${impact.toFixed(1)} (${owaspLevel(impact)})`,
    };
}

// --- Registry ---

export const SCORING_SYSTEMS = {
    CVSS_3_1: {
        key: "CVSS_3_1",
        label: "CVSS 3.1",
        maxScore: 10,
        fields: CVSS_FIELDS,
        compute: computeCvss,
        severityForScore: cvssSeverity,
    },
    OWASP_RR: {
        key: "OWASP_RR",
        label: "OWASP Risk Rating",
        maxScore: 9,
        fields: OWASP_FIELDS,
        compute: computeOwasp,
        severityForScore: owaspSeverity,
    },
};

/**
 * Normalise a score entry after any change: recompute from inputs and apply
 * the override, so the stored entry always carries its final score, severity
 * and vector.
 */
export function finaliseScore(entry) {
    const system = SCORING_SYSTEMS[entry.system];
    if (!system) return entry;
    const result = system.compute(entry.inputs || {});
    const overridden = !!entry.overridden && entry.overrideScore !== null && entry.overrideScore !== undefined && entry.overrideScore !== "";
    const effective = overridden ? Math.min(Math.max(Number(entry.overrideScore), 0), system.maxScore) : result?.score ?? null;
    return {
        ...entry,
        label: system.label,
        computed: result?.score ?? null,
        score: effective,
        overridden,
        severity: effective === null ? null : (overridden ? system.severityForScore(effective) : result.severity),
        vector: result?.vector ?? null,
        detail: result?.detail ?? null,
    };
}

/** Map a score's severity label onto the finding severity enum. */
export function severityEnumFor(label) {
    const map = { critical: "CRITICAL", high: "HIGH", medium: "MEDIUM", low: "LOW", note: "LOW", none: "LOW" };
    return map[String(label || "").toLowerCase()] || null;
}
