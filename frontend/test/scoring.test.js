// node --test test/ -- the finding scoring engine: CVSS 3.1 against values
// from the official FIRST calculator, OWASP RR, and override finalisation.
import assert from "node:assert/strict";
import { test } from "node:test";

import { SCORING_SYSTEMS, cvssSeverity, finaliseScore, owaspSeverity, severityEnumFor } from "../src/scoring/index.js";

const cvss = SCORING_SYSTEMS.CVSS_3_1;
const owasp = SCORING_SYSTEMS.OWASP_RR;

// ---------------------------------------------------------------------------
// CVSS 3.1
// ---------------------------------------------------------------------------

// Expected scores computed with the official FIRST CVSS 3.1 calculator.
const KNOWN_VECTORS = [
    [{ AV: "N", AC: "L", PR: "N", UI: "N", S: "U", C: "H", I: "H", A: "H" }, 9.8, "Critical"],
    [{ AV: "N", AC: "L", PR: "N", UI: "N", S: "C", C: "H", I: "H", A: "H" }, 10.0, "Critical"],
    [{ AV: "N", AC: "L", PR: "L", UI: "R", S: "C", C: "L", I: "L", A: "N" }, 5.4, "Medium"],
    [{ AV: "L", AC: "H", PR: "H", UI: "R", S: "U", C: "L", I: "N", A: "N" }, 1.8, "Low"],
    [{ AV: "N", AC: "L", PR: "N", UI: "N", S: "U", C: "N", I: "N", A: "N" }, 0.0, "None"],
];

for (const [inputs, score, severity] of KNOWN_VECTORS) {
    test(`CVSS 3.1: ${Object.values(inputs).join("")} scores ${score} (${severity})`, () => {
        const out = cvss.compute(inputs);
        assert.equal(out.score, score);
        assert.equal(out.severity, severity);
    });
}

test("CVSS 3.1: vector string matches the metric order and prefix", () => {
    const out = cvss.compute(KNOWN_VECTORS[0][0]);
    assert.equal(out.vector, "CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H");
});

test("CVSS 3.1: incomplete inputs compute nothing", () => {
    assert.equal(cvss.compute({ AV: "N", AC: "L" }), null);
    assert.equal(cvss.compute({}), null);
});

test("cvssSeverity: band edges", () => {
    assert.equal(cvssSeverity(0), "None");
    assert.equal(cvssSeverity(0.1), "Low");
    assert.equal(cvssSeverity(3.9), "Low");
    assert.equal(cvssSeverity(4.0), "Medium");
    assert.equal(cvssSeverity(6.9), "Medium");
    assert.equal(cvssSeverity(7.0), "High");
    assert.equal(cvssSeverity(8.9), "High");
    assert.equal(cvssSeverity(9.0), "Critical");
    assert.equal(cvssSeverity(10), "Critical");
});

// ---------------------------------------------------------------------------
// OWASP Risk Rating
// ---------------------------------------------------------------------------

/** Picks the option at a relative position (0 = lowest weight, 1 = highest) for every factor. */
const owaspInputs = (position) => Object.fromEntries(
    owasp.fields.map((f) => [f.key, f.options[Math.round(position * (f.options.length - 1))].key]),
);

test("OWASP RR: all-lowest factors land LOW likelihood and impact", () => {
    const out = owasp.compute(owaspInputs(0));
    assert.match(out.detail, /Likelihood \d+\.\d \(LOW\) × Impact \d+\.\d \(LOW\)/);
    assert.equal(out.severity, "Note"); // LOW x LOW on the official matrix
    assert.equal(out.vector, null);
});

test("OWASP RR: all-highest factors are Critical", () => {
    const out = owasp.compute(owaspInputs(1));
    assert.equal(out.severity, "Critical"); // HIGH x HIGH
    assert.ok(out.score > 6 && out.score <= 9);
});

test("OWASP RR: middle factors are Medium", () => {
    const mid = Object.fromEntries(owasp.fields.map((f) => [f.key, f.options[Math.floor(f.options.length / 2)].key]));
    assert.equal(owasp.compute(mid).severity, "Medium");
});

test("OWASP RR: incomplete inputs compute nothing", () => {
    const partial = owaspInputs(1);
    delete partial.motive;
    assert.equal(owasp.compute(partial), null);
});

test("owaspSeverity bands: <3 Low, <6 Medium, else High", () => {
    assert.equal(owaspSeverity(2.9), "Low");
    assert.equal(owaspSeverity(3), "Medium");
    assert.equal(owaspSeverity(5.9), "Medium");
    assert.equal(owaspSeverity(6), "High");
});

// ---------------------------------------------------------------------------
// finaliseScore
// ---------------------------------------------------------------------------

const fullCvss = KNOWN_VECTORS[0][0];

test("finaliseScore: computed entry carries label, score, severity and vector", () => {
    const out = finaliseScore({ system: "CVSS_3_1", inputs: fullCvss, overridden: false, overrideScore: null });
    assert.equal(out.label, "CVSS 3.1");
    assert.equal(out.computed, 9.8);
    assert.equal(out.score, 9.8);
    assert.equal(out.severity, "Critical");
    assert.equal(out.overridden, false);
    assert.match(out.vector, /^CVSS:3\.1\//);
});

test("finaliseScore: override replaces the score and recomputes severity, computed stays", () => {
    const out = finaliseScore({ system: "CVSS_3_1", inputs: fullCvss, overridden: true, overrideScore: "7.5" });
    assert.equal(out.computed, 9.8);
    assert.equal(out.score, 7.5);
    assert.equal(out.severity, "High");
    assert.equal(out.overridden, true);
});

test("finaliseScore: override clamps to the system's scale", () => {
    assert.equal(finaliseScore({ system: "CVSS_3_1", inputs: fullCvss, overridden: true, overrideScore: 42 }).score, 10);
    assert.equal(finaliseScore({ system: "OWASP_RR", inputs: {}, overridden: true, overrideScore: 42 }).score, 9);
    assert.equal(finaliseScore({ system: "CVSS_3_1", inputs: fullCvss, overridden: true, overrideScore: -3 }).score, 0);
});

test("finaliseScore: an empty override falls back to the computed score", () => {
    const out = finaliseScore({ system: "CVSS_3_1", inputs: fullCvss, overridden: true, overrideScore: "" });
    assert.equal(out.overridden, false);
    assert.equal(out.score, 9.8);
});

test("finaliseScore: incomplete inputs and no override mean no score", () => {
    const out = finaliseScore({ system: "CVSS_3_1", inputs: { AV: "N" }, overridden: false, overrideScore: null });
    assert.equal(out.computed, null);
    assert.equal(out.score, null);
    assert.equal(out.severity, null);
});

test("finaliseScore: unknown system passes through untouched", () => {
    const entry = { system: "DREAD", inputs: {} };
    assert.equal(finaliseScore(entry), entry);
});

// ---------------------------------------------------------------------------
// severityEnumFor
// ---------------------------------------------------------------------------

test("severityEnumFor: maps score labels onto the finding severity enum", () => {
    assert.equal(severityEnumFor("Critical"), "CRITICAL");
    assert.equal(severityEnumFor("high"), "HIGH");
    assert.equal(severityEnumFor("Medium"), "MEDIUM");
    assert.equal(severityEnumFor("Low"), "LOW");
    assert.equal(severityEnumFor("Note"), "LOW");
    assert.equal(severityEnumFor("None"), "LOW");
    assert.equal(severityEnumFor("bogus"), null);
    assert.equal(severityEnumFor(undefined), null);
});
