// Self-check tests for Teacher's Decimal Addition & Subtraction Whiteboard.
const assert = require("assert");
const fs = require("fs");
const path = require("path");

const htmlPath = path.join(__dirname, "..", "modules", "tablica-dziesietne-dodawanie-odejmowanie.html");
const html = fs.readFileSync(htmlPath, "utf8");
const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
assert.ok(scriptMatch, "Inline <script> block must exist");
const script = scriptMatch[1];

// 1. Syntax check
new Function(script);

// 2. Extract pure logic before DOM bindings
const startIdx = script.indexOf("function parseDecimalString");
const endIdx = script.indexOf("// DOM references");
assert.ok(startIdx !== -1 && endIdx !== -1, "Logic section markers must exist");
const api = new Function(
  `${script.slice(startIdx, endIdx)}\nreturn { parseDecimalString, formatScaledDecimal, evaluateStep, decimalsEqual, buildColumnMatrix, verifyColumnAnswer };`
)();

// 3. Exact decimal arithmetic (no IEEE-754 drift on 0,1 + 0,2 == 0,3)
const s1 = api.evaluateStep({ terms: [{ op: "+", val: "0,1" }, { op: "+", val: "0,2" }] });
const s2 = api.evaluateStep({ terms: [{ op: "+", val: "0,3" }] });
assert.strictEqual(api.decimalsEqual(s1, s2), true, "0,1 + 0,2 must exactly equal 0,3");

// 4. Starter chain: 12,4 - 3,57 = 12,40 - 3,57 = 8,83
const c1 = api.evaluateStep({ terms: [{ op: "+", val: "12,4" }, { op: "-", val: "3,57" }] });
const c2 = api.evaluateStep({ terms: [{ op: "+", val: "12,40" }, { op: "-", val: "3,57" }] });
const c3 = api.evaluateStep({ terms: [{ op: "+", val: "8,83" }] });
const wrong = api.evaluateStep({ terms: [{ op: "+", val: "8,93" }] });
assert.strictEqual(api.decimalsEqual(c1, c2), true);
assert.strictEqual(api.decimalsEqual(c2, c3), true);
assert.strictEqual(api.decimalsEqual(c1, wrong), false);

// 5. Whole number minus decimal: 5 - 1,28 = 3,72
const w1 = api.evaluateStep({ terms: [{ op: "+", val: "5" }, { op: "-", val: "1,28" }] });
const w2 = api.evaluateStep({ terms: [{ op: "+", val: "3,72" }] });
assert.strictEqual(api.decimalsEqual(w1, w2), true);

// 6. Column matrix builds padded zeros cleanly
const mat = api.buildColumnMatrix({ terms: [{ op: "+", val: "12,4" }, { op: "-", val: "3,57" }] }, true);
assert.strictEqual(mat.maxInt, 2);
assert.strictEqual(mat.maxFrac, 2);
assert.strictEqual(mat.rows[0].fracDigits[1].ch, "0");
assert.strictEqual(mat.rows[0].fracDigits[1].padded, true);
assert.strictEqual(mat.resultRow.intDigits.join("").trim(), "8");
assert.strictEqual(mat.resultRow.fracDigits.map((d) => d.ch).join(""), "83");

// 7. Hidden-result column verification
assert.strictEqual(api.verifyColumnAnswer(mat, "8,83").ok, true, "Exact answer accepted");
assert.strictEqual(api.verifyColumnAnswer(mat, "8.830").ok, true, "Dot separator and trailing zero accepted");
assert.strictEqual(api.verifyColumnAnswer(mat, "88,3").status, "comma", "Misplaced comma detected");
assert.strictEqual(api.verifyColumnAnswer(mat, "8,93").status, "wrong", "Wrong digits rejected");
assert.strictEqual(api.verifyColumnAnswer(mat, "").status, "empty", "Empty answer rejected");
assert.ok(html.includes('id="btn-hide-result"'), "Hide-result toolbar toggle must exist");

console.log("ALL_DEC_ADD_SUB_BOARD_CHECKS_PASSED");
