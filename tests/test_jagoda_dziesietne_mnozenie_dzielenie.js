// Self-check tests for Jagoda's Decimal Multiplication & Division module.
const assert = require("assert");
const fs = require("fs");
const path = require("path");

const htmlPath = path.join(__dirname, "..", "modules", "jagoda-dziesietne-mnozenie-dzielenie.html");
const html = fs.readFileSync(htmlPath, "utf8");
const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
assert.ok(scriptMatch, "Inline <script> block must exist");
const script = scriptMatch[1];

// 1. Syntax check
new Function(script);

// 2. Extract pure logic
const startIdx = script.indexOf("function gcdBig");
const endIdx = script.indexOf("// DOM references & UI state");
assert.ok(startIdx !== -1 && endIdx !== -1, "Logic section markers must exist");
const api = new Function(
  `${script.slice(startIdx, endIdx)}\nreturn { STEPS, EXERCISES, WATCH_EXAMPLES, solveExercise, verifyStep1Prepare, verifyStep2Calc, verifyStep3Comma, verifyStep4Trim, generateExercises, generatePracticeSets, validateCustomExercise, getRecallOptions, buildMulColumnModel, buildDivColumnModel };`
)();

assert.strictEqual(api.STEPS.length, 4, "Decimal mul/div procedure must have 4 fixed steps");

// 3. Verify all starter & watch exercises solve cleanly
[...api.EXERCISES, ...api.WATCH_EXAMPLES].forEach((ex, i) => {
  const sol = api.solveExercise(ex);
  assert.ok(sol !== null, `Ex ${i}: must produce terminating decimal`);
  assert.ok(sol.finalDisplay.length > 0);
});

// 4. Verify 4-step multiplication with trailing zero cleanup: 0,5 * 0,4 = 0,20 -> 0,2
const solMul = api.solveExercise({ a: "0,5", op: "*", b: "0,4" });
assert.strictEqual(solMul.step1A, "5");
assert.strictEqual(solMul.step1B, "4");
assert.strictEqual(solMul.step2ResultStr, "20");
assert.strictEqual(solMul.rawResultStr, "0,20");
assert.strictEqual(solMul.finalDisplay, "0,2");
assert.strictEqual(solMul.needsTrim, true);

assert.strictEqual(api.verifyStep1Prepare(solMul, "", "", true).ok, false);
assert.strictEqual(api.verifyStep1Prepare(solMul, "5", "4", false).ok, true);
assert.strictEqual(api.verifyStep2Calc(solMul, "0,20").ok, false, "Step 2 asks for natural product");
assert.strictEqual(api.verifyStep2Calc(solMul, "20").ok, true);
assert.strictEqual(api.verifyStep3Comma(solMul, "2,0", false).ok, false, "Wrong comma place rejected");
assert.strictEqual(api.verifyStep3Comma(solMul, "0,20", false).ok, true);
assert.strictEqual(api.verifyStep4Trim(solMul, "", true).ok, false, "Must trim 0,20");
assert.strictEqual(api.verifyStep4Trim(solMul, "0,2", false).ok, true);

// 5. Verify 4-step division with 2-place comma shift: 1,2 : 0,04 = 120 : 4 = 30
const solDiv = api.solveExercise({ a: "1,2", op: ":", b: "0,04" });
assert.strictEqual(solDiv.step1A, "120");
assert.strictEqual(solDiv.step1B, "4");
assert.strictEqual(solDiv.finalDisplay, "30");
assert.strictEqual(api.verifyStep1Prepare(solDiv, "", "", true).ok, false);
assert.strictEqual(api.verifyStep1Prepare(solDiv, "12", "4", false).ok, false, "Must shift dividend by 2 places too");
assert.strictEqual(api.verifyStep1Prepare(solDiv, "120", "4", false).ok, true);
assert.strictEqual(api.verifyStep2Calc(solDiv, "30").ok, true);
assert.strictEqual(api.verifyStep3Comma(solDiv, "", true).ok, true);
assert.strictEqual(api.verifyStep4Trim(solDiv, "", true).ok, true);

// 6. Generator across all 3 levels and ops
[1, 2, 3].forEach((lvl) => {
  ["mix", "*", ":"].forEach((opMode) => {
    const gen = api.generateExercises(10, opMode, lvl);
    assert.strictEqual(gen.length, 10, `Level ${lvl} (${opMode}) must generate 10 unique exercises`);
    gen.forEach((ex) => {
      const sol = api.solveExercise(ex);
      assert.ok(sol !== null);
      if (opMode !== "mix") assert.strictEqual(ex.op, opMode);
      if (lvl === 1 && ex.op === ":") assert.strictEqual(sol.shiftPlaces, 0, "Level 1 division uses natural divisor");
    });
  });
});

// 7. Custom validator rejects division by zero and repeating decimals (e.g., 1,0 : 3)
assert.strictEqual(api.validateCustomExercise("1,2", ":", "0,04").ok, true);
assert.strictEqual(api.validateCustomExercise("1,2", ":", "0").ok, false, "Reject division by zero");
assert.strictEqual(api.validateCustomExercise("1,0", ":", "3").ok, false, "Reject repeating decimal 1/3");

// 8. Verify fresh session sets: 8 unique guided + 8 unique recall with zero overlap
const sets = api.generatePracticeSets(8, "mix", 3);
assert.strictEqual(sets.guided.length, 8, "Guided set must have 8 exercises");
assert.strictEqual(sets.recall.length, 8, "Recall set must have 8 exercises");
const allKeys = new Set([...sets.guided, ...sets.recall].map((ex) => `${ex.a}${ex.op}${ex.b}`));
assert.strictEqual(allKeys.size, 16, "Guided and recall sets must have 16 distinct exercises with zero overlap");
assert.ok(script.includes("const freshSets = generatePracticeSets(8"), "Module open must generate fresh 8+8 sets");

// 9. Verify columnar written models match solveExercise across all starter & generated exercises
[...api.EXERCISES, ...sets.guided, ...sets.recall].forEach((ex, i) => {
  const sol = api.solveExercise(ex);
  if (ex.op === "*") {
    const m = api.buildMulColumnModel(ex.a, ex.b);
    assert.ok(m, `Mul col model ${i} must build`);
    assert.strictEqual(m.finalDisplay, sol.finalDisplay, `Mul col model ${i} finalDisplay matches solver`);
  } else {
    const d = api.buildDivColumnModel(ex.a, ex.b);
    assert.ok(d, `Div col model ${i} must build`);
    assert.strictEqual(d.finalDisplay, sol.finalDisplay, `Div col model ${i} finalDisplay matches solver`);
    assert.ok(d.steps.length >= 1, `Div col model ${i} has subtraction steps`);
  }
});

console.log("ALL_DEC_MUL_DIV_STUDENT_CHECKS_PASSED");
