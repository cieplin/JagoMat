// Self-check tests for fraction board math, colors, and cut-line logic.
const assert = require("assert");
const fs = require("fs");
const path = require("path");

const htmlPath = path.join(__dirname, "..", "modules", "tablica-ulamki.html");
const html = fs.readFileSync(htmlPath, "utf8");
const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
assert.ok(scriptMatch, "Inline <script> block must exist");
const script = scriptMatch[1];

// 1. Verify full script parses with zero syntax errors.
new Function(script);

// 2. Extract pure logic functions before DOM bindings.
const startIdx = script.indexOf("const DENOMINATOR_COLORS");
const endIdx = script.indexOf("// DOM references");
assert.ok(startIdx !== -1 && endIdx !== -1, "Logic section markers must exist");
const fnCode = script.slice(startIdx, endIdx);
const api = new Function(
  `${fnCode}\nreturn { getDenominatorColor, gcd, lcm, termToRational, evaluateStep, rationalsEqual, getCutDenominator };`
)();

// 3. Starter chain: 1/2 + 1/3 = 3/6 + 2/6 = 5/6
const s1 = api.evaluateStep({
  terms: [
    { op: "+", whole: "", num: "1", den: "2" },
    { op: "+", whole: "", num: "1", den: "3" }
  ]
});
const s2 = api.evaluateStep({
  terms: [
    { op: "+", whole: "", num: "3", den: "6" },
    { op: "+", whole: "", num: "2", den: "6" }
  ]
});
const s3 = api.evaluateStep({
  terms: [{ op: "+", whole: "", num: "5", den: "6" }]
});
assert.strictEqual(api.rationalsEqual(s1, s2), true, "1/2 + 1/3 must equal 3/6 + 2/6");
assert.strictEqual(api.rationalsEqual(s2, s3), true, "3/6 + 2/6 must equal 5/6");

// 4. Incorrect student hypothesis: 1/2 != 2/6
const w1 = api.evaluateStep({ terms: [{ op: "+", whole: "", num: "1", den: "2" }] });
const w2 = api.evaluateStep({ terms: [{ op: "+", whole: "", num: "2", den: "6" }] });
assert.strictEqual(api.rationalsEqual(w1, w2), false, "1/2 must not equal 2/6");

// 5. Mixed numbers & improper fractions: 7/6 == 1 1/6
const m1 = api.evaluateStep({ terms: [{ op: "+", whole: "", num: "7", den: "6" }] });
const m2 = api.evaluateStep({ terms: [{ op: "+", whole: "1", num: "1", den: "6" }] });
assert.strictEqual(api.rationalsEqual(m1, m2), true, "7/6 must equal 1 1/6");

// 6. Subtraction: 3/4 - 1/2 == 1/4
const sub1 = api.evaluateStep({
  terms: [
    { op: "+", whole: "", num: "3", den: "4" },
    { op: "-", whole: "", num: "1", den: "2" }
  ]
});
const sub2 = api.evaluateStep({ terms: [{ op: "+", whole: "", num: "1", den: "4" }] });
assert.strictEqual(api.rationalsEqual(sub1, sub2), true, "3/4 - 1/2 must equal 1/4");

// 7. Denominator color consistency
assert.strictEqual(api.getDenominatorColor(6), api.getDenominatorColor(6));
assert.strictEqual(api.getDenominatorColor(37), api.getDenominatorColor(37));
assert.notStrictEqual(api.getDenominatorColor(2), api.getDenominatorColor(3));
assert.notStrictEqual(api.getDenominatorColor(2), api.getDenominatorColor(6));

// 8. Cut-line denominator detection
const ex = {
  steps: [
    {
      terms: [
        { op: "+", whole: "", num: "1", den: "2", mul: "" },
        { op: "+", whole: "", num: "1", den: "3", mul: "" }
      ]
    },
    {
      terms: [
        { op: "+", whole: "", num: "3", den: "6", mul: "" },
        { op: "+", whole: "", num: "2", den: "6", mul: "" }
      ]
    }
  ]
};
assert.strictEqual(api.getCutDenominator(ex, 0, ex.steps[0].terms[0]), 6, "1/2 should cut into 6");
assert.strictEqual(api.getCutDenominator(ex, 0, ex.steps[0].terms[1]), 6, "1/3 should cut into 6");
assert.strictEqual(api.getCutDenominator(ex, 1, ex.steps[1].terms[0]), null, "3/6 needs no cut");

console.log("ALL_CHECKS_PASSED");
