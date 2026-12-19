/**
 * The finding quality review, without spending a token: pure helpers, and
 * analyzeFinding's refusal/retry/redaction cascade with a scripted model.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { analyzeFinding, normalise, parseResult, redactText } from '../src/services/qaService.js';

// ---------------------------------------------------------------------------
// parseResult
// ---------------------------------------------------------------------------

test('parseResult: bare JSON, fenced JSON, and prose around it all parse', () => {
    assert.deepEqual(parseResult('{"a":1}'), { a: 1 });
    assert.deepEqual(parseResult('```json\n{"a":1}\n```'), { a: 1 });
    assert.deepEqual(parseResult('Here is the review:\n{"a":1}\nHope this helps!'), { a: 1 });
});

test('parseResult: no JSON object throws', () => {
    assert.throws(() => parseResult('I cannot help with that.'), /no JSON object/);
});

// ---------------------------------------------------------------------------
// normalise
// ---------------------------------------------------------------------------

const rawResult = (overrides = {}) => ({
    overallScore: 70,
    categories: {
        completeness: { score: 80, issues: [] },
        technical: { score: 60, issues: [] },
        grammar: { score: 90, issues: [] },
    },
    ...overrides,
});

test('normalise: scores clamp to 0-100 and round', () => {
    const out = normalise(rawResult({ overallScore: 250, categories: { completeness: { score: -5, issues: [] }, technical: { score: 61.4, issues: [] }, grammar: { score: 'bogus', issues: [] } } }));
    assert.equal(out.overallScore, 100);
    assert.equal(out.categories.completeness.score, 0);
    assert.equal(out.categories.technical.score, 61);
    assert.equal(out.categories.grammar.score, 0);
});

test('normalise: malformed issues dropped, bad severity becomes medium, fields default to strings', () => {
    const out = normalise(rawResult({
        categories: {
            completeness: {
                score: 50,
                issues: [
                    { title: 'Real issue', severity: 'CATASTROPHIC', description: 42, recommendation: null },
                    { severity: 'high' }, // no title: dropped
                    'not even an object',
                    { title: '  ', severity: 'low' }, // blank title: dropped
                ],
            },
            technical: { score: 50, issues: 'nope' },
            grammar: { score: 50 },
        },
    }));
    assert.equal(out.categories.completeness.issues.length, 1);
    assert.deepEqual(out.categories.completeness.issues[0], {
        title: 'Real issue', severity: 'medium', description: '', recommendation: '',
    });
    assert.deepEqual(out.categories.technical.issues, []);
    assert.deepEqual(out.categories.grammar.issues, []);
});

test('normalise: missing overallScore falls back to the category average', () => {
    const raw = rawResult();
    delete raw.overallScore;
    assert.equal(normalise(raw).overallScore, Math.round((80 + 60 + 90) / 3));
});

test('normalise: missing categories come back empty rather than absent', () => {
    const out = normalise({ overallScore: 10 });
    for (const key of ['completeness', 'technical', 'grammar']) {
        assert.deepEqual(out.categories[key], { score: 0, issues: [] });
    }
});

// ---------------------------------------------------------------------------
// redactText
// ---------------------------------------------------------------------------

test('redactText: inline commands and fenced blocks go, prose stays', () => {
    assert.equal(
        redactText('Run `hashcat -m 13100 h.txt` then review.'),
        'Run [REDACTED COMMAND] then review.',
    );
    assert.equal(
        redactText('Steps:\n```\nGetUserSPNs.py corp/user -request\n```\nDone.'),
        'Steps:\n[REDACTED COMMAND BLOCK]\nDone.',
    );
    assert.equal(redactText(null), null);
    assert.equal(redactText('no commands here'), 'no commands here');
});

// ---------------------------------------------------------------------------
// analyzeFinding cascade, with a scripted model
// ---------------------------------------------------------------------------

const finding = {
    id: 'f1',
    title: 'Kerberoasting',
    severity: 'CRITICAL',
    description: 'SPNs with RC4.',
    reproductionSteps: '1. `GetUserSPNs.py corp/user` 2. crack',
    impact: 'Domain compromise.',
    recommendation: 'gMSAs.',
    affectedSystems: ['dc01'],
};

const goodReply = JSON.stringify(rawResult());
const refusal = () => Object.assign(new Error('model returned no text (stop_reason: refusal)'), { code: 'refusal' });

/** A model that walks through the given script; records every prompt. */
function scriptedModel(script) {
    const prompts = [];
    const call = async (prompt) => {
        prompts.push(prompt);
        const step = script.shift();
        if (step instanceof Error) throw step;
        return { text: step, model: 'scripted' };
    };
    return { call, prompts };
}

test('analyzeFinding: clean first call, not marked redacted', async () => {
    const { call, prompts } = scriptedModel([goodReply]);
    const out = await analyzeFinding({ finding, engagement: { name: 'E' } }, call);
    assert.equal(prompts.length, 1);
    assert.match(prompts[0], /GetUserSPNs/);
    assert.equal(out.result.redacted, false);
    assert.equal(out.result.overallScore, 70);
});

test('analyzeFinding: one refusal retries at full fidelity', async () => {
    const { call, prompts } = scriptedModel([refusal(), goodReply]);
    const out = await analyzeFinding({ finding, engagement: {} }, call);
    assert.equal(prompts.length, 2);
    assert.match(prompts[1], /GetUserSPNs/); // still unredacted
    assert.equal(out.result.redacted, false);
});

test('analyzeFinding: two refusals fall back to an openly redacted review', async () => {
    const { call, prompts } = scriptedModel([refusal(), refusal(), goodReply]);
    const out = await analyzeFinding({ finding, engagement: {} }, call);
    assert.equal(prompts.length, 3);
    assert.doesNotMatch(prompts[2], /GetUserSPNs/);
    assert.match(prompts[2], /\[REDACTED COMMAND\]/);
    assert.match(prompts[2], /replaced raw tool command strings/); // the model is told
    assert.equal(out.result.redacted, true);
});

test('analyzeFinding: a third refusal propagates as a refusal', async () => {
    const { call } = scriptedModel([refusal(), refusal(), refusal()]);
    await assert.rejects(analyzeFinding({ finding, engagement: {} }, call), (err) => err.code === 'refusal');
});

test('analyzeFinding: unparseable reply gets one JSON nudge on the same prompt', async () => {
    const { call, prompts } = scriptedModel(['Sure! The finding looks rough.', goodReply]);
    const out = await analyzeFinding({ finding, engagement: {} }, call);
    assert.equal(prompts.length, 2);
    assert.match(prompts[1], /was not valid JSON/);
    assert.equal(out.result.overallScore, 70);
});

test('analyzeFinding: after a redacted fallback, the JSON nudge stays redacted', async () => {
    const { call, prompts } = scriptedModel([refusal(), refusal(), 'not json', goodReply]);
    const out = await analyzeFinding({ finding, engagement: {} }, call);
    assert.equal(prompts.length, 4);
    assert.doesNotMatch(prompts[3], /GetUserSPNs/);
    assert.match(prompts[3], /was not valid JSON/);
    assert.equal(out.result.redacted, true);
});

test('analyzeFinding: non-refusal errors are not retried', async () => {
    const boom = new Error('network down');
    const { call, prompts } = scriptedModel([boom]);
    await assert.rejects(analyzeFinding({ finding, engagement: {} }, call), /network down/);
    assert.equal(prompts.length, 1);
});
