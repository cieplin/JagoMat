// Self-check tests for Jagoda's Decimal Addition & Subtraction module.
const assert = require("assert");
const fs = require("fs");
const path = require("path");

const htmlPath = path.join(__dirname, "..", "modules", "jagoda-dziesietne-dodawanie-odejmowanie.html");
const html = fs.readFileSync(htmlPath, "utf8");
const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
assert.ok(scriptMatch, "Inline <script> block must exist");
const script = scriptMatch[1];

// 1. Syntax check
new Function(script);

// 2. Extract pure logic
const startIdx = script.indexOf("function pow10Big");
const endIdx = script.indexOf("// DOM references & UI state");
assert.ok(startIdx !== -1 && endIdx !== -1, "Logic section markers must exist");
const api = new Function(
  `${script.slice(startIdx, endIdx)}\nreturn { STEPS, EXERCISES, WATCH_EXAMPLES, solveExercise, verifyStep1Pad, verifyStep2Places, verifyStep3Compute, verifyStep4Trim, generateExercises, generatePracticeSets, validateCustomExercise, getRecallOptions };`
)();

assert.strictEqual(api.STEPS.length, 4, "Decimal +/- procedure must have 4 fixed steps");

// 3. Verify all starter & watch exercises solve cleanly with non-negative results
[...api.EXERCISES, ...api.WATCH_EXAMPLES].forEach((ex, i) => {
  const sol = api.solveExercise(ex);
  assert.ok(sol.resScaled >= 0n, `Ex ${i}: result must be non-negative`);
  assert.ok(sol.finalDisplay.length > 0, `Ex ${i}: finalDisplay non-empty`);
});

// 4. Verify all 4 step verifiers on 12,4 - 3,57 = 8,83
const sol1 = api.solveExercise({ a: "12,4", op: "-", b: "3,57" });
assert.strictEqual(sol1.needsStep1, true);
assert.strictEqual(sol1.maxScale, 2);
assert.strictEqual(sol1.finalDisplay, "8,83");
assert.strictEqual(api.verifyStep1Pad(sol1, "", "", true).ok, false, "Must pad zeros on 12,4 - 3,57");
assert.strictEqual(api.verifyStep1Pad(sol1, "12,40", "3,57", false).ok, true);
assert.strictEqual(api.verifyStep2Places(sol1, "3").ok, false, "Reject adding decimal places");
assert.strictEqual(api.verifyStep2Places(sol1, "2").ok, true);
assert.strictEqual(api.verifyStep3Compute(sol1, "88,3").ok, false, "Reject misplaced comma");
assert.strictEqual(api.verifyStep3Compute(sol1, "8,83").ok, true);
assert.strictEqual(api.verifyStep4Trim(sol1, "", true).ok, true, "8,83 needs no trimming");

// 5. Verify trailing zero trimming on 2,45 + 1,55 = 4,00 -> 4
const sol2 = api.solveExercise({ a: "2,45", op: "+", b: "1,55" });
assert.strictEqual(sol2.rawResultStr, "4,00");
assert.strictEqual(sol2.finalDisplay, "4");
assert.strictEqual(sol2.needsTrim, true);
assert.strictEqual(api.verifyStep4Trim(sol2, "", true).ok, false, "4,00 must reject already-simple");
assert.strictEqual(api.verifyStep4Trim(sol2, "4,00", false).ok, false, "4,00 must require trimming");
assert.strictEqual(api.verifyStep4Trim(sol2, "4", false).ok, true, "Trimmed 4 accepted");

// 6. Generator across all 3 levels and ops
[1, 2, 3].forEach((lvl) => {
  ["mix", "+", "-"].forEach((opMode) => {
    const gen = api.generateExercises(10, opMode, lvl);
    assert.strictEqual(gen.length, 10, `Level ${lvl} (${opMode}) must generate 10 unique exercises`);
    gen.forEach((ex) => {
      const sol = api.solveExercise(ex);
      assert.ok(sol.resScaled >= 0n);
      if (opMode !== "mix") assert.strictEqual(ex.op, opMode);
      if (lvl === 1) assert.strictEqual(sol.needsStep1, false, "Level 1 must not require padding");
    });
  });
});

// 7. Custom validator
assert.strictEqual(api.validateCustomExercise("5", "-", "1,28").ok, true);
assert.strictEqual(api.validateCustomExercise("1,2", "-", "3,5").ok, false, "Reject negative subtraction");
assert.strictEqual(api.validateCustomExercise("5", "+", "3").ok, false, "Require at least one decimal");

// 8. Recall options across all 4 steps
for (let i = 0; i < api.STEPS.length; i++) {
  const opts = api.getRecallOptions(i);
  assert.strictEqual(opts.length, 3);
  assert.ok(opts.some((o) => o.id === i + 1));
}

// 9. Verify fresh session sets: 8 unique guided + 8 unique recall with zero overlap
const sets = api.generatePracticeSets(8, "mix", 3);
assert.strictEqual(sets.guided.length, 8, "Guided set must have 8 exercises");
assert.strictEqual(sets.recall.length, 8, "Recall set must have 8 exercises");
const allKeys = new Set([...sets.guided, ...sets.recall].map((ex) => `${ex.a}${ex.op}${ex.b}`));
assert.strictEqual(allKeys.size, 16, "Guided and recall sets must have 16 distinct exercises with zero overlap");
assert.ok(script.includes("const freshSets = generatePracticeSets(8"), "Module open must generate fresh 8+8 sets");

console.log("ALL_DEC_ADD_SUB_STUDENT_CHECKS_PASSED");
