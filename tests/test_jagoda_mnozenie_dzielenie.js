// Self-check tests for Jagoda's Multiplication & Division module (modules/jagoda-mnozenie-dzielenie.html).
const assert = require("assert");
const fs = require("fs");
const path = require("path");

const studentHtmlPath = path.join(__dirname, "..", "modules", "jagoda-mnozenie-dzielenie.html");
const boardHtmlPath = path.join(__dirname, "..", "modules", "tablica-ulamki.html");

const studentHtml = fs.readFileSync(studentHtmlPath, "utf8");
const boardHtml = fs.readFileSync(boardHtmlPath, "utf8");

const scriptMatch = studentHtml.match(/<script>([\s\S]*?)<\/script>/);
assert.ok(scriptMatch, "Inline <script> block must exist in jagoda-mnozenie-dzielenie.html");
const script = scriptMatch[1];

// 1. Syntax check
new Function(script);

// 2. Extract pure logic
const startIdx = script.indexOf("const DENOMINATOR_COLORS");
const endIdx = script.indexOf("// DOM references & UI state");
assert.ok(startIdx !== -1 && endIdx !== -1, "Logic section markers must exist");
const api = new Function(
  `${script.slice(startIdx, endIdx)}\nreturn { getDenominatorColor, gcd, STEPS, EXERCISES, WATCH_EXAMPLES, solveExercise, verifyStep1Improper, verifyStep2Reciprocal, verifyStep3Cancel, verifyStep4Final, generateExercises, generatePracticeSets, validateCustomExercise, getRecallOptions };`
)();

assert.strictEqual(api.STEPS.length, 4, "Multiplication/division procedure must have 4 fixed steps");

// 3. Verify all starter & watch exercises solve accurately
[...api.EXERCISES, ...api.WATCH_EXAMPLES].forEach((ex, idx) => {
  const sol = api.solveExercise(ex);
  const t1N = ex.w1 > 0 && ex.n1 === 0 ? ex.w1 : ex.w1 * ex.d1 + ex.n1;
  const t1D = ex.w1 > 0 && ex.n1 === 0 ? 1 : ex.d1;
  const t2N = ex.w2 > 0 && ex.n2 === 0 ? ex.w2 : ex.w2 * ex.d2 + ex.n2;
  const t2D = ex.w2 > 0 && ex.n2 === 0 ? 1 : ex.d2;

  const expectedN = ex.op === ":" ? t1N * t2D : t1N * t2N;
  const expectedD = ex.op === ":" ? t1D * t2N : t1D * t2D;

  assert.strictEqual(expectedN * sol.prodD, sol.prodN * expectedD, `Ex ${idx}: exact rational product/quotient`);
  assert.strictEqual(api.gcd(sol.prodN, sol.prodD), 1, `Ex ${idx}: product after Step 3 must be irreducible`);
  assert.strictEqual(sol.finalWhole * sol.prodD + sol.finalRemN, sol.prodN, `Ex ${idx}: mixed decomposition exact`);
});

// 4. Verify all 4 step verifiers on 1 1/2 : 3/4 = 3/2 * 4/3 = 1/1 * 2/1 = 2
const exMixDiv = { w1: 1, n1: 1, d1: 2, op: ":", w2: 0, n2: 3, d2: 4 };
const solMixDiv = api.solveExercise(exMixDiv);
assert.strictEqual(api.verifyStep1Improper(exMixDiv, solMixDiv, "", "", "", "", true).ok, false, "Must convert 1 1/2");
assert.strictEqual(api.verifyStep1Improper(exMixDiv, solMixDiv, 3, 2, 3, 4, false).ok, true, "3/2 : 3/4 accepted");

assert.strictEqual(api.verifyStep2Reciprocal(solMixDiv, "", "", "", "", true).ok, false, "Must flip division");
assert.strictEqual(api.verifyStep2Reciprocal(solMixDiv, 2, 3, 4, 3, false).ok, false, "Reject flipping first fraction");
assert.strictEqual(api.verifyStep2Reciprocal(solMixDiv, 3, 2, 3, 4, false).ok, false, "Reject unflipped second fraction");
assert.strictEqual(api.verifyStep2Reciprocal(solMixDiv, 3, 2, 4, 3, false).ok, true, "3/2 * 4/3 accepted");

assert.strictEqual(api.verifyStep3Cancel(solMixDiv, "", "", "", "", true).ok, false, "Must cross-cancel 3/2 * 4/3");
assert.strictEqual(api.verifyStep3Cancel(solMixDiv, 1, 1, 2, 1, false).ok, true, "1/1 * 2/1 accepted");

assert.strictEqual(api.verifyStep4Final(solMixDiv, "2", "", "").ok, true, "Whole result 2 accepted");
assert.strictEqual(api.verifyStep4Final(solMixDiv, "", "2", "1").ok, false, "2/1 nudged to write whole 2");

// 5. Verify both valid cancellation paths (diagonal vs vertical) are accepted on 2/4 * 3/2 = 3/4
const exTwoWays = { w1: 0, n1: 2, d1: 4, op: "*", w2: 0, n2: 3, d2: 2 };
const solTwoWays = api.solveExercise(exTwoWays);
assert.strictEqual(api.verifyStep3Cancel(solTwoWays, 1, 4, 3, 1, false).ok, true, "Diagonal cancel 1/4 * 3/1 accepted");
assert.strictEqual(api.verifyStep3Cancel(solTwoWays, 1, 2, 3, 2, false).ok, true, "Vertical cancel 1/2 * 3/2 accepted");

// 6. Verify generator across all 3 levels and operations
[1, 2, 3].forEach((lvl) => {
  ["mix", "*", ":"].forEach((opMode) => {
    const gen = api.generateExercises(10, opMode, lvl);
    assert.strictEqual(gen.length, 10, `Level ${lvl} (${opMode}) must generate 10 unique exercises`);
    gen.forEach((ex) => {
      if (lvl === 1 || lvl === 2) {
        assert.strictEqual(ex.w1 === 0 && ex.w2 === 0, true, `Level ${lvl} has no mixed numbers`);
      }
      if (lvl === 2) {
        assert.strictEqual(api.solveExercise(ex).needsStep3, true, "Level 2 must involve cancellation");
      }
      if (opMode !== "mix") {
        assert.strictEqual(ex.op, opMode);
      }
    });
  });
});

// 7. Custom exercise validator (fractions, mixed numbers, pure whole numbers)
assert.strictEqual(api.validateCustomExercise("", "3", "5", "*", "", "5", "9").ok, true);
assert.strictEqual(api.validateCustomExercise("2", "1", "3", ":", "1", "1", "6").ok, true);
assert.strictEqual(api.validateCustomExercise("4", "", "", ":", "", "2", "3").ok, true, "Pure whole number 4 : 2/3");
assert.strictEqual(api.validateCustomExercise("", "", "", "*", "", "2", "3").ok, false, "Empty first number rejected");

// 8. Palette parity with original Teacher Whiteboard
const boardScript = boardHtml.match(/<script>([\s\S]*?)<\/script>/)[1];
const bApi = new Function(
  `${boardScript.slice(boardScript.indexOf("const DENOMINATOR_COLORS"), boardScript.indexOf("// DOM references"))}\nreturn { getDenominatorColor };`
)();
[2, 3, 4, 5, 6, 8, 10, 12].forEach((d) => {
  assert.strictEqual(api.getDenominatorColor(d), bApi.getDenominatorColor(d), `Color parity for /${d}`);
});

// 9. Verify fresh session sets: 8 unique guided + 8 unique recall with zero overlap
const sets = api.generatePracticeSets(8, "mix", 3);
assert.strictEqual(sets.guided.length, 8, "Guided set must have 8 exercises");
assert.strictEqual(sets.recall.length, 8, "Recall set must have 8 exercises");
const allKeys = new Set(
  [...sets.guided, ...sets.recall].map((ex) => `${ex.w1}:${ex.n1}/${ex.d1}${ex.op}${ex.w2}:${ex.n2}/${ex.d2}`)
);
assert.strictEqual(allKeys.size, 16, "Guided and recall sets must have 16 distinct exercises with zero overlap");
assert.ok(script.includes("const freshSets = generatePracticeSets(8"), "Module open must generate fresh 8+8 sets");

console.log("ALL_MUL_DIV_STUDENT_CHECKS_PASSED");
