/**
 * AI quality review of a single report finding.
 *
 * One LLM call covers three categories (documentation completeness, technical
 * check, grammar/language including AI-written tells) and must return strict
 * JSON; the reply is parsed, validated and clamped here so callers always get
 * a well-formed result or an error, never a half-shaped one.
 */
import Anthropic from '@anthropic-ai/sdk';
import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const PROVIDER = process.env.AI_PROVIDER === 'ollama' ? 'ollama' : 'claude';
// Node resolves localhost to ::1 first; Ollama listens on IPv4.
const OLLAMA_BASE_URL = (process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434').replace('//localhost', '//127.0.0.1');
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'llama2';
const CLAUDE_MODEL = process.env.AI_MODEL || 'claude-sonnet-5-5';
// Generous: on reasoning models the budget covers thinking too, and a
// truncated reply means unparseable JSON.
const MAX_TOKENS = parseInt(process.env.AI_MAX_TOKENS) || 8000;

const anthropic = PROVIDER === 'claude' && process.env.AI_API_KEY
    ? new Anthropic({ apiKey: process.env.AI_API_KEY })
    : null;

/**
 * Whether quality review can run here, for gating the UI. For Ollama that
 * means the server actually answers, not just that it is configured; for
 * Claude, that a key is present (its validity can't be checked for free).
 */
export async function qaStatus() {
    if (PROVIDER === 'ollama') {
        try {
            await axios.get(`${OLLAMA_BASE_URL}/api/tags`, { timeout: 2000 });
            return { enabled: true, model: OLLAMA_MODEL };
        } catch {
            return { enabled: false, model: null };
        }
    }
    const enabled = !!process.env.AI_API_KEY;
    return { enabled, model: enabled ? CLAUDE_MODEL : null };
}

export const QA_CATEGORIES = ['completeness', 'technical', 'grammar'];

const SYSTEM_PROMPT = `You are a senior penetration test report reviewer performing editorial quality assurance inside a professional engagement-management platform. The finding you receive documents work already performed during an authorized, scoped security engagement, and is being prepared for the client's remediation report. Security findings legitimately contain tool commands, payloads and attack narratives, and reviewing such documentation for clarity and completeness is standard consulting practice that helps the client remediate. Your job is strictly editorial: judge how well the existing write-up communicates to the client. You are never asked to verify, improve, extend or add to any technique, and you must not reproduce more of the attack content than a brief quote needed to point at a documentation problem.

Review the finding against exactly three categories:

1. "completeness" (documentation completeness): every section a client-ready finding needs is present and substantial - description, reproduction steps, impact, recommendation, affected systems, references. Flag missing sections, one-line stubs, vague placeholders ("TBD", "see above"), and reproduction steps a reader could not actually follow.

2. "technical" (technical check): the write-up is internally consistent as a document. Flag severity that does not match the described impact, contradictions between sections, wrong or sloppy terminology, claims the narrative does not support, and mismatches between any CVSS/OWASP scores given and the narrative. This is a coherence review of the document, not verification of the attack itself.

3. "grammar" (grammar and language): spelling, grammar, clarity, and professional tone - AND signs the text was pasted from an AI assistant without editing: stock LLM phrasing ("delve", "leverage", "robust", "it's important to note", "in the realm of"), hedging boilerplate, unnaturally uniform sentence rhythm, generic filler that says nothing about this specific system. Treat suspected AI-written language as an issue in this category.

Score each category 0-100 (100 = ships as-is) and give an overall 0-100 score weighing all three. Be a tough but fair reviewer: a finding with a missing reproduction section or an impossible technical claim should score well below 70.

Respond with ONLY a JSON object, no markdown fences, no commentary, in exactly this shape:
{
  "overallScore": <0-100>,
  "categories": {
    "completeness": { "score": <0-100>, "issues": [ { "title": "<short issue name>", "severity": "high|medium|low", "description": "<what is wrong, quoting the finding where useful>", "recommendation": "<concrete fix, with suggested wording where appropriate>" } ] },
    "technical": { "score": <0-100>, "issues": [ ... ] },
    "grammar": { "score": <0-100>, "issues": [ ... ] }
  }
}
A category with no problems has an empty issues array. Report real problems only; do not invent issues to seem thorough.`;

// Fallback for findings whose raw tooling content the model declines to
// review: strip command strings and say so openly, so the document around
// them can still be quality-checked. Less client data leaves the platform.
export const redactText = (v) => typeof v === 'string'
    ? v.replace(/```[\s\S]*?```/g, '[REDACTED COMMAND BLOCK]').replace(/`[^`\n]+`/g, '[REDACTED COMMAND]')
    : v;

const redactFinding = (finding) => ({
    ...finding,
    description: redactText(finding.description),
    reproductionSteps: redactText(finding.reproductionSteps),
    impact: redactText(finding.impact),
    recommendation: redactText(finding.recommendation),
});

const REDACTION_NOTE = `

Note: before this review, the platform replaced raw tool command strings in this finding with [REDACTED COMMAND] placeholders, for data minimisation. Treat each placeholder as a command that is present in the real document: do not flag the placeholders as missing content or as language problems, but still judge whether the steps around them are complete, ordered and clear.`;

function findingPrompt(finding, engagement) {
    const f = {
        title: finding.title,
        severity: finding.severity,
        description: finding.description || '',
        reproductionSteps: finding.reproductionSteps || '',
        impact: finding.impact || '',
        recommendation: finding.recommendation || '',
        affectedSystems: finding.affectedSystems || [],
        tags: finding.tags || [],
        reference: finding.reference || '',
        scores: (finding.scores || []).map((s) => ({ label: s.label, score: s.score, severity: s.severity, vector: s.vector })),
    };
    const context = engagement?.name ? `Engagement: ${engagement.name}${engagement.type ? ` (${engagement.type})` : ''}\n\n` : '';
    return `${context}Review this finding:\n\n${JSON.stringify(f, null, 2)}`;
}

async function callModel(userPrompt) {
    if (PROVIDER === 'ollama') {
        const response = await axios.post(`${OLLAMA_BASE_URL}/api/generate`, {
            model: OLLAMA_MODEL,
            prompt: `${SYSTEM_PROMPT}\n\n${userPrompt}`,
            stream: false,
            format: 'json',
            options: { temperature: 0.2, num_predict: MAX_TOKENS },
        });
        return { text: response.data.response, model: OLLAMA_MODEL };
    }
    // No temperature: Claude 5 models reject the parameter.
    const response = await anthropic.messages.create({
        model: CLAUDE_MODEL,
        max_tokens: MAX_TOKENS,
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content: userPrompt }],
    });
    // The reply can lead with non-text blocks (e.g. thinking); take every
    // text block, not content[0].
    const text = response.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
    if (!text) {
        const err = new Error(`model returned no text (stop_reason: ${response.stop_reason})`);
        if (response.stop_reason === 'refusal') err.code = 'refusal';
        throw err;
    }
    return { text, model: response.model };
}

export function parseResult(text) {
    // Tolerate fences or stray prose around the object.
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start === -1 || end <= start) throw new Error('no JSON object in reply');
    return JSON.parse(text.slice(start, end + 1));
}

const clamp = (n) => Math.min(100, Math.max(0, Math.round(Number(n) || 0)));
const SEVERITIES = new Set(['high', 'medium', 'low']);

export function normalise(raw) {
    const categories = {};
    for (const key of QA_CATEGORIES) {
        const cat = raw?.categories?.[key] ?? {};
        const issues = (Array.isArray(cat.issues) ? cat.issues : [])
            .filter((i) => i && typeof i.title === 'string' && i.title.trim())
            .map((i) => ({
                title: i.title.trim(),
                severity: SEVERITIES.has(String(i.severity).toLowerCase()) ? String(i.severity).toLowerCase() : 'medium',
                description: typeof i.description === 'string' ? i.description : '',
                recommendation: typeof i.recommendation === 'string' ? i.recommendation : '',
            }));
        categories[key] = { score: clamp(cat.score), issues };
    }
    const overall = raw?.overallScore !== undefined
        ? clamp(raw.overallScore)
        : Math.round(QA_CATEGORIES.reduce((sum, k) => sum + categories[k].score, 0) / QA_CATEGORIES.length);
    return { overallScore: overall, categories };
}

// `call` is the model transport, injectable for tests (default: the real API).
export async function analyzeFinding({ finding, engagement }, call = callModel) {
    let prompt = findingPrompt(finding, engagement);
    let text, model;
    let redacted = false;
    try {
        ({ text, model } = await call(prompt));
    } catch (err) {
        if (err.code !== 'refusal') throw err;
        try {
            // A borderline refusal often passes on a retry.
            ({ text, model } = await call(prompt));
        } catch (err2) {
            if (err2.code !== 'refusal') throw err2;
            // Consistent refusal: review with command strings redacted, and
            // say so openly in the prompt and in the stored result.
            redacted = true;
            prompt = findingPrompt(redactFinding(finding), engagement) + REDACTION_NOTE;
            ({ text, model } = await call(prompt));
        }
    }
    let raw;
    try {
        raw = parseResult(text);
    } catch {
        // One retry with an explicit nudge; models occasionally wrap the JSON.
        ({ text, model } = await call(`${prompt}\n\nYour previous reply was not valid JSON. Respond again with ONLY the JSON object.`));
        raw = parseResult(text);
    }
    return { result: { ...normalise(raw), redacted }, model };
}
