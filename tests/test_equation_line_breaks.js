"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");

const MODULES_DIR = path.join(__dirname, "..", "modules");

const STUDENT_MODULES = [
  "jagoda-wspolny-mianownik.html",
  "jagoda-mnozenie-dzielenie.html",
  "jagoda-dziesietne-dodawanie-odejmowanie.html",
  "jagoda-dziesietne-mnozenie-dzielenie.html"
];

const WHITEBOARD_MODULES = [
  "tablica-ulamki.html",
  "tablica-mnozenie-dzielenie.html",
  "tablica-dziesietne-dodawanie-odejmowanie.html",
  "tablica-dziesietne-mnozenie-dzielenie.html"
];

function readModule(filename) {
  return fs.readFileSync(path.join(MODULES_DIR, filename), "utf8");
}

for (const file of [...STUDENT_MODULES, ...WHITEBOARD_MODULES]) {
  const html = readModule(file);

  // 1. .chain-segment must be defined with flex-wrap: nowrap and flex-shrink: 0
  assert.match(
    html,
    /\.chain-segment\s*\{[^}]*flex-wrap:\s*nowrap;/,
    `${file}: .chain-segment must set flex-wrap: nowrap`
  );
  assert.match(
    html,
    /\.chain-segment\s*\{[^}]*flex-shrink:\s*0;/,
    `${file}: .chain-segment must set flex-shrink: 0`
  );

  // 2. @media print must avoid breaking inside .chain-segment and reset overflow
  const printIdx = html.indexOf("@media print");
  assert.ok(printIdx !== -1, `${file}: missing @media print block`);
  const printSlice = html.slice(printIdx, html.indexOf("</style>", printIdx));
  assert.match(
    printSlice,
    /\.chain-segment\s*\{[^}]*break-inside:\s*avoid;/,
    `${file}: @media print must set break-inside: avoid on .chain-segment`
  );
  assert.match(
    printSlice,
    /overflow:\s*visible;/,
    `${file}: @media print must reset chain overflow to visible`
  );
}

for (const file of STUDENT_MODULES) {
  const html = readModule(file);

  // Interactive input expressions must stay on one line via .expr-group
  assert.match(
    html,
    /\.expr-group\s*\{[^}]*flex-wrap:\s*nowrap;/,
    `${file}: .expr-group must set flex-wrap: nowrap`
  );
  assert.ok(
    html.includes('exprGrp.className = "expr-group"'),
    `${file}: must wrap interactive input expressions in .expr-group`
  );

  // Must create .chain-segment wrappers in renderChainInto / renderVisualStage
  assert.ok(
    html.includes('seg.className = "chain-segment"'),
    `${file}: must construct .chain-segment wrappers`
  );

  // Must not append raw text-node operators directly onto chainEl
  assert.ok(
    !html.includes("chainEl.appendChild(document.createTextNode("),
    `${file}: must not append raw text-node operators directly to chainEl`
  );

  // Fraction chains must not append bare createOpSpan directly onto container
  assert.ok(
    !html.includes("container.appendChild(createOpSpan("),
    `${file}: must not append bare operator spans directly to container`
  );
}

for (const file of WHITEBOARD_MODULES) {
  const html = readModule(file);

  // Must group eqConn and stepGroup inside .chain-segment
  assert.ok(
    html.includes('segment.className = "chain-segment"'),
    `${file}: must construct .chain-segment wrappers in renderAll`
  );
  assert.ok(
    html.includes("segment.appendChild(eqConn)"),
    `${file}: must append eqConn to segment, not directly to chain`
  );
  assert.ok(
    html.includes("segment.appendChild(stepGroup)"),
    `${file}: must append stepGroup to segment, not directly to chain`
  );
  assert.ok(
    !html.includes("chain.appendChild(eqConn)"),
    `${file}: must not append eqConn directly to chain`
  );
  assert.ok(
    !html.includes("chain.appendChild(stepGroup)"),
    `${file}: must not append stepGroup directly to chain`
  );

  // .step-group must not shrink/wrap its terms
  assert.match(
    html,
    /\.step-group\s*\{[^}]*flex-shrink:\s*0;/,
    `${file}: .step-group must set flex-shrink: 0`
  );
}

// Verify extra decimal whiteboard grid preview grouping
const decBoardHtml = readModule("tablica-dziesietne-dodawanie-odejmowanie.html");
assert.ok(
  decBoardHtml.includes('lhs.className = "chain-segment"') &&
    decBoardHtml.includes('rhs.className = "chain-segment"'),
  "tablica-dziesietne-dodawanie-odejmowanie.html: renderGridPreview must wrap LHS and RHS in .chain-segment"
);

// Verify decimal mul/div student module separates note badge row from equation chain
const decMulDivStudentHtml = readModule("jagoda-dziesietne-mnozenie-dzielenie.html");
assert.ok(
  decMulDivStudentHtml.includes('noteBadgeRow.className = "chain-note-row"'),
  "jagoda-dziesietne-mnozenie-dzielenie.html: must render multiplication note badge in .chain-note-row"
);

console.log("ALL_EQUATION_LINE_BREAK_CHECKS_PASSED");
