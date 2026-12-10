// Self-check tests for Teacher's Multiplication & Division Whiteboard (modules/tablica-mnozenie-dzielenie.html).
const assert = require("assert");
const fs = require("fs");
const path = require("path");

const htmlPath = path.join(__dirname, "..", "modules", "tablica-mnozenie-dzielenie.html");
const html = fs.readFileSync(htmlPath, "utf8");
const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
assert.ok(scriptMatch, "Inline <script> block must exist in tablica-mnozenie-dzielenie.html");
const script = scriptMatch[1];

// 1. Verify full script parses with zero syntax errors.
new Function(script);

// 2. Extract pure logic functions before DOM bindings.
const startIdx = script.indexOf("const DENOMINATOR_COLORS");
const endIdx = script.indexOf("// DOM references");
assert.ok(startIdx !== -1 && endIdx !== -1, "Logic section markers must exist");
const api = new Function(
  `${script.slice(startIdx, endIdx)}\nreturn { getDenominatorColor, gcd, termToRational, evaluateStep, rationalsEqual, checkStepCancellation, findAreaGridPair };`
)();

// 3. Starter chain: 1 1/2 : 3/4 = 3/2 * 4/3 (cross-cancelled to 1/1 * 2/1) = 2
const step1 = {
  terms: [
    { op: "*", whole: "1", num: "1", den: "2", cancelNum: "", cancelDen: "" },
    { op: ":", whole: "", num: "3", den: "4", cancelNum: "", cancelDen: "" }
  ]
};
const step2 = {
  terms: [
    { op: "*", whole: "", num: "3", den: "2", cancelNum: "1", cancelDen: "1" },
    { op: "*", whole: "", num: "4", den: "3", cancelNum: "2", cancelDen: "1" }
  ]
};
const step3 = {
  terms: [{ op: "*", whole: "2", num: "", den: "", cancelNum: "", cancelDen: "" }]
};

const v1 = api.evaluateStep(step1);
const v2 = api.evaluateStep(step2);
const v3 = api.evaluateStep(step3);
assert.strictEqual(api.rationalsEqual(v1, v2), true, "1 1/2 : 3/4 must equal cancelled 3/2 * 4/3");
assert.strictEqual(api.rationalsEqual(v2, v3), true, "Cancelled 3/2 * 4/3 must equal whole number 2");
assert.strictEqual(api.checkStepCancellation(step2).valid, true, "Valid cross-cancellation must pass check");

// 4. Reject canceling inside a division step before flipping to multiplication
const prematureCancel = {
  terms: [
    { op: "*", whole: "", num: "3", den: "4", cancelNum: "1", cancelDen: "" },
    { op: ":", whole: "", num: "3", den: "5", cancelNum: "1", cancelDen: "" }
  ]
};
assert.strictEqual(
  api.checkStepCancellation(prematureCancel).valid,
  false,
  "Canceling before converting division to multiplication must be flagged"
);

// 5. Reject invalid factor cancellation (e.g. canceling 3 and 4 to 1 and 2)
const badCancel = {
  terms: [
    { op: "*", whole: "", num: "3", den: "5", cancelNum: "1", cancelDen: "" },
    { op: "*", whole: "", num: "2", den: "4", cancelNum: "", cancelDen: "2" }
  ]
};
assert.strictEqual(api.checkStepCancellation(badCancel).valid, false, "Mismatched divisors must be flagged");

// 6. Division by zero returns null safely without throwing
const divZero = {
  terms: [
    { op: "*", whole: "", num: "1", den: "2", cancelNum: "", cancelDen: "" },
    { op: ":", whole: "", num: "0", den: "3", cancelNum: "", cancelDen: "" }
  ]
};
assert.strictEqual(api.evaluateStep(divZero), null, "Division by 0 must safely return null");

// 7. Area grid pair detection
const gridPair = api.findAreaGridPair({
  steps: [
    {
      terms: [
        { op: "*", whole: "", num: "1", den: "2" },
        { op: "*", whole: "", num: "3", den: "4" }
      ]
    }
  ]
});
assert.deepStrictEqual(gridPair, { n1: 1, d1: 2, n2: 3, d2: 4 });

console.log("ALL_MUL_DIV_BOARD_CHECKS_PASSED");
