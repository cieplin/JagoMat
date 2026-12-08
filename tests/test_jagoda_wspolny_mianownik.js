// Self-check tests for Jagoda's Common Denominator module and A4 cheat sheet.
const assert = require("assert");
const fs = require("fs");
const path = require("path");

const studentHtmlPath = path.join(__dirname, "..", "modules", "jagoda-wspolny-mianownik.html");
const teacherHtmlPath = path.join(__dirname, "..", "modules", "tablica-ulamki.html");

const studentHtml = fs.readFileSync(studentHtmlPath, "utf8");
const teacherHtml = fs.readFileSync(teacherHtmlPath, "utf8");

const scriptMatch = studentHtml.match(/<script>([\s\S]*?)<\/script>/);
assert.ok(scriptMatch, "Inline <script> block must exist in student module");
const script = scriptMatch[1];

// 1. Verify full script parses with zero syntax errors.
new Function(script);

// 2. Extract pure logic functions before DOM bindings.
const startIdx = script.indexOf("const DENOMINATOR_COLORS");
const endIdx = script.indexOf("// DOM references & UI state");
assert.ok(startIdx !== -1 && endIdx !== -1, "Logic markers must exist");
const api = new Function(
  `${script.slice(startIdx, endIdx)}\nreturn { DENOMINATOR_COLORS, getDenominatorColor, lcm, STEPS, EXERCISES, WATCH_EXAMPLES, solveExercise, getRecallOptions, generateExercises, validateCustomExercise };`
)();

// 3. Verify all exercises and watch examples produce valid, positive, exact results.
[...api.EXERCISES, ...api.WATCH_EXAMPLES].forEach((ex, i) => {
  const sol = api.solveExercise(ex);
  assert.strictEqual(sol.commonDen % ex.d1, 0, `Exercise ${i}: commonDen divisible by d1`);
  assert.strictEqual(sol.commonDen % ex.d2, 0, `Exercise ${i}: commonDen divisible by d2`);
  assert.strictEqual(ex.d1 * sol.mul1, sol.commonDen, `Exercise ${i}: d1 * mul1 == commonDen`);
  assert.strictEqual(ex.d2 * sol.mul2, sol.commonDen, `Exercise ${i}: d2 * mul2 == commonDen`);
  assert.strictEqual(sol.expN1, ex.n1 * sol.mul1, `Exercise ${i}: expN1 exact`);
  assert.strictEqual(sol.expN2, ex.n2 * sol.mul2, `Exercise ${i}: expN2 exact`);
  assert.ok(sol.resN > 0, `Exercise ${i}: result numerator must be positive (${sol.resN})`);
  // Cross-multiply exact equivalence check: n1/d1 (+/-) n2/d2 == resN/resD
  const leftNum = ex.op === "-" ? ex.n1 * ex.d2 - ex.n2 * ex.d1 : ex.n1 * ex.d2 + ex.n2 * ex.d1;
  const leftDen = ex.d1 * ex.d2;
  assert.strictEqual(leftNum * sol.resD, sol.resN * leftDen, `Exercise ${i}: exact rational equality`);
});

// 4. Verify Active Recall options always include 3 distinct choices containing the correct step.
for (let stepIdx = 0; stepIdx < api.STEPS.length; stepIdx++) {
  const opts = api.getRecallOptions(stepIdx);
  assert.strictEqual(opts.length, 3, `Step ${stepIdx + 1}: must present 3 choices`);
  const ids = new Set(opts.map((o) => o.id));
  assert.strictEqual(ids.size, 3, `Step ${stepIdx + 1}: choices must be unique`);
  assert.ok(ids.has(stepIdx + 1), `Step ${stepIdx + 1}: must include correct step`);
}

// 5. Verify shared denominator colors match Teacher's Whiteboard for key denominators.
const teacherScript = teacherHtml.match(/<script>([\s\S]*?)<\/script>/)[1];
const tStart = teacherScript.indexOf("const DENOMINATOR_COLORS");
const tEnd = teacherScript.indexOf("// DOM references");
const teacherApi = new Function(`${teacherScript.slice(tStart, tEnd)}\nreturn { getDenominatorColor };`)();

[2, 3, 4, 5, 6, 8, 10, 12, 15].forEach((d) => {
  assert.strictEqual(
    api.getDenominatorColor(d),
    teacherApi.getDenominatorColor(d),
    `Denominator /${d} color must match between Teacher Whiteboard and Student Module`
  );
});

// 6. Verify automatic exercise generator (denominators 2..12, lcm <= 24, positive results, uniqueness)
["mix", "+", "-"].forEach((opMode) => {
  const generated = api.generateExercises(15, opMode);
  assert.strictEqual(generated.length, 15, `Generator (${opMode}) must produce requested count`);
  const keys = new Set();
  generated.forEach((ex, idx) => {
    assert.ok(ex.d1 >= 2 && ex.d1 <= 12, `Gen ${idx}: d1 in [2..12]`);
    assert.ok(ex.d2 >= 2 && ex.d2 <= 12, `Gen ${idx}: d2 in [2..12]`);
    assert.notStrictEqual(ex.d1, ex.d2, `Gen ${idx}: denominators must differ`);
    assert.ok(api.lcm(ex.d1, ex.d2) <= 24, `Gen ${idx}: lcm <= 24 for crisp circles`);
    if (opMode !== "mix") assert.strictEqual(ex.op, opMode, `Gen ${idx}: respects op filter`);
    const sol = api.solveExercise(ex);
    assert.ok(sol.resN > 0, `Gen ${idx}: result numerator must be strictly positive`);
    const key = `${ex.n1}/${ex.d1}${ex.op}${ex.n2}/${ex.d2}`;
    assert.ok(!keys.has(key), `Gen ${idx}: no duplicate exercises`);
    keys.add(key);
  });
});

// 7. Verify manual custom exercise validation
assert.strictEqual(api.validateCustomExercise(3, 8, "+", 5, 12).ok, true, "Valid custom + up to 12");
assert.strictEqual(api.validateCustomExercise(5, 6, "-", 1, 4).ok, true, "Valid custom - with positive result");
assert.strictEqual(api.validateCustomExercise(1, 4, "-", 5, 6).ok, false, "Reject negative subtraction");
assert.strictEqual(api.validateCustomExercise(1, 6, "+", 5, 6).ok, false, "Reject identical denominators");
assert.strictEqual(api.validateCustomExercise(1, 13, "+", 1, 4).ok, false, "Reject denominator > 12");

console.log("ALL_STUDENT_MODULE_CHECKS_PASSED");
