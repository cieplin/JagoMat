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
  `${script.slice(startIdx, endIdx)}\nreturn { parseDecimalString, evaluateStep, rationalsEqual, getStepDecimalHint, findMulGridPair, buildMulColumnModel, buildDivColumnModel, buildWrittenColumnModel, verifyColumnAnswer };`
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

// 8. Columnar multiplication (single-digit and multi-digit partial products)
const mulSimple = api.buildMulColumnModel("0,3", "0,4");
assert.strictEqual(mulSimple.ok, true);
assert.strictEqual(mulSimple.partials.length, 0);
assert.strictEqual(mulSimple.rawResultStr, "0,12");
assert.strictEqual(mulSimple.finalDisplay, "0,12");

const mulMulti = api.buildMulColumnModel("2,5", "1,4");
assert.strictEqual(mulMulti.ok, true);
assert.strictEqual(mulMulti.partials.length, 2);
assert.strictEqual(mulMulti.partials[0].digits, "100");
assert.strictEqual(mulMulti.partials[1].digits, "25");
assert.strictEqual(mulMulti.partials[1].shift, 1);
assert.strictEqual(mulMulti.rawResultStr, "3,50");
assert.strictEqual(mulMulti.finalDisplay, "3,5");

// 9. Polish long-division column model ("kreska nad dzielną")
const divShift = api.buildDivColumnModel("1,2", "0,04");
assert.strictEqual(divShift.ok, true);
assert.strictEqual(divShift.shiftedDividendStr, "120");
assert.strictEqual(divShift.divisorStr, "4");
assert.strictEqual(divShift.quotientChars.join(""), "30");
assert.strictEqual(divShift.finalDisplay, "30");

const divDec = api.buildDivColumnModel("4,8", "2");
assert.strictEqual(divDec.ok, true);
assert.strictEqual(divDec.quotientChars.join(""), "24");
assert.strictEqual(divDec.intLen, 1);
assert.strictEqual(divDec.hasDecimal, true);
assert.strictEqual(divDec.finalDisplay, "2,4");

const divAppend = api.buildDivColumnModel("1", "4");
assert.strictEqual(divAppend.ok, true);
assert.strictEqual(divAppend.quotientChars.join(""), "025");
assert.strictEqual(divAppend.finalDisplay, "0,25");
assert.strictEqual(divAppend.dividendCells[1].appended, true);

const divRepeat = api.buildDivColumnModel("1", "3");
assert.strictEqual(divRepeat.ok, false);
assert.strictEqual(divRepeat.reason, "repeating");

// 10. Hidden-result column verification
assert.strictEqual(api.verifyColumnAnswer(mulMulti, "3,5").ok, true);
assert.strictEqual(api.verifyColumnAnswer(mulMulti, "3,50").ok, true);
assert.strictEqual(api.verifyColumnAnswer(mulMulti, "35").status, "comma");
assert.strictEqual(api.verifyColumnAnswer(divShift, "30").ok, true);
assert.strictEqual(api.verifyColumnAnswer(divShift, "3").status, "comma");
assert.strictEqual(api.verifyColumnAnswer(divShift, "40").status, "wrong");
assert.ok(html.includes('id="btn-column"'), "Columnar toggle button must exist");
assert.ok(html.includes('id="btn-hide-result"'), "Hide-result toggle button must exist");

console.log("ALL_DEC_MUL_DIV_BOARD_CHECKS_PASSED");
