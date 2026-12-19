// Self-check tests for Teacher's Decimal Multiplication & Division Whiteboard.
const assert = require("assert");
const fs = require("fs");
const path = require("path");

const htmlPath = path.join(__dirname, "..", "modules", "tablica-dziesietne-mnozenie-dzielenie.html");
const html = fs.readFileSync(htmlPath, "utf8");
const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
assert.ok(scriptMatch, "Inline <script> block must exist");
const script = scriptMatch[1];

// 1. Syntax check
new Function(script);

// 2. Extract pure logic
const startIdx = script.indexOf("function gcdBig");
const endIdx = script.indexOf("// DOM references");
assert.ok(startIdx !== -1 && endIdx !== -1, "Logic section markers must exist");
const api = new Function(
  `${script.slice(startIdx, endIdx)}\nreturn { parseDecimalString, evaluateStep, rationalsEqual, getStepDecimalHint, findMulGridPair };`
)();

// 3. Starter chain: 1,2 : 0,04 = 120 : 4 = 30
const s1 = api.evaluateStep({ terms: [{ op: "*", val: "1,2" }, { op: ":", val: "0,04" }] });
const s2 = api.evaluateStep({ terms: [{ op: "*", val: "120" }, { op: ":", val: "4" }] });
const s3 = api.evaluateStep({ terms: [{ op: "*", val: "30" }] });
assert.strictEqual(api.rationalsEqual(s1, s2), true, "1,2 : 0,04 must equal 120 : 4");
assert.strictEqual(api.rationalsEqual(s2, s3), true, "120 : 4 must equal 30");

// 4. Exact decimal multiplication: 0,1 * 0,2 = 0,02 (no floating-point drift)
const m1 = api.evaluateStep({ terms: [{ op: "*", val: "0,1" }, { op: "*", val: "0,2" }] });
const m2 = api.evaluateStep({ terms: [{ op: "*", val: "0,02" }] });
const mBad = api.evaluateStep({ terms: [{ op: "*", val: "0,2" }] });
assert.strictEqual(api.rationalsEqual(m1, m2), true);
assert.strictEqual(api.rationalsEqual(m1, mBad), false);

// 5. Division by zero returns null safely
const divZero = api.evaluateStep({ terms: [{ op: "*", val: "1,5" }, { op: ":", val: "0" }] });
assert.strictEqual(divZero, null);

// 6. Step hints (shift for division, total places for multiplication)
const divHint = api.getStepDecimalHint({ terms: [{ op: "*", val: "1,2" }, { op: ":", val: "0,04" }] });
assert.ok(divHint.includes("120 : 4"), `Expected shifted hint 120 : 4, got: ${divHint}`);
const mulHint = api.getStepDecimalHint({ terms: [{ op: "*", val: "0,3" }, { op: "*", val: "0,04" }] });
assert.ok(mulHint.includes("1 + 2 = 3"), `Expected 1 + 2 = 3 hint, got: ${mulHint}`);

// 7. Area grid detection
const pair = api.findMulGridPair({ steps: [{ terms: [{ op: "*", val: "0,3" }, { op: "*", val: "0,4" }] }] });
assert.deepStrictEqual(pair, { a: 3, b: 4 });

console.log("ALL_DEC_MUL_DIV_BOARD_CHECKS_PASSED");
