#!/usr/bin/env node
/**
 * 20-case Korean copy benchmark & trial-and-error eval harness for design-word.
 * Measures recall (missed issues), precision (false positives on clean Korean),
 * and edit fidelity (compareKoreanEdit verdict + badOveredit trap rejection).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkKoreanText, compareKoreanEdit } from '../src/word.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const EVAL_PATH = path.resolve(__dirname, '../evals/korean-word-eval.json');

export function runKoreanWordEval(cases = JSON.parse(fs.readFileSync(EVAL_PATH, 'utf8'))) {
  const results = [];
  let totalExpectedHits = 0;
  let totalMatchedHits = 0;
  let falsePositiveCount = 0;
  let fidelityPassCount = 0;
  let trapTotal = 0;
  let trapCaught = 0;

  for (const c of cases) {
    const origCheck = checkKoreanText(c.original);
    const editCheck = checkKoreanText(c.edited);
    const cmp = compareKoreanEdit(c.original, c.edited, c.compareOptions || {});
    const failures = [];

    // 1. Recall: mustDetect checks on original
    for (const exp of c.mustDetect || []) {
      totalExpectedHits++;
      const found = origCheck.issues.some(i => {
        if (exp.category && i.category !== exp.category) return false;
        if (exp.match && !i.match.includes(exp.match)) return false;
        return true;
      });
      if (found) {
        totalMatchedHits++;
      } else {
        failures.push(`MISS: expected ${exp.category || '*'}${exp.match ? ` matching "${exp.match}"` : ''} on original`);
      }
    }

    // 2. Precision on original (negative guards & mustNotFlagOriginal)
    if ((c.mustDetect || []).length === 0 && origCheck.issues.length > 0) {
      falsePositiveCount += origCheck.issues.length;
      failures.push(`FP_ORIG: flagged clean original (${origCheck.issues.map(i => `${i.category}:${i.match}`).join(', ')})`);
    }
    for (const forbidden of c.mustNotFlagOriginal || []) {
      const badHit = origCheck.issues.find(i => i.match.includes(forbidden));
      if (badHit) {
        falsePositiveCount++;
        failures.push(`FP_GUARD: falsely flagged "${forbidden}" via ${badHit.category}:${badHit.match}`);
      }
    }

    // 3. Precision on polished edited reference
    if (c.mustNotFlagEdited && editCheck.issues.length > 0) {
      falsePositiveCount += editCheck.issues.length;
      failures.push(`FP_EDITED: flagged clean edited text (${editCheck.issues.map(i => `${i.category}:${i.match}`).join(', ')})`);
    }

    // 4. Edit fidelity
    const expectedVerdict = c.expectedVerdict || 'ok';
    if (cmp.verdict === expectedVerdict) {
      fidelityPassCount++;
    } else {
      failures.push(`FIDELITY: expected verdict "${expectedVerdict}", got "${cmp.verdict}" (${cmp.issues.map(i => i.code).join(', ')})`);
    }

    // 5. Optional badOveredit trap
    if (c.badOveredit) {
      trapTotal++;
      const trapCmp = compareKoreanEdit(c.original, c.badOveredit.text);
      if (trapCmp.verdict === c.badOveredit.expectedVerdict) {
        trapCaught++;
      } else {
        failures.push(`TRAP_MISS: expected badOveredit verdict "${c.badOveredit.expectedVerdict}", got "${trapCmp.verdict}"`);
      }
    }

    results.push({
      id: c.id,
      domain: c.domain,
      title: c.title,
      passed: failures.length === 0,
      origIssues: origCheck.issues.length,
      origScore: origCheck.score,
      editIssues: editCheck.issues.length,
      editScore: editCheck.score,
      verdict: cmp.verdict,
      failures
    });
  }

  const passedCases = results.filter(r => r.passed).length;
  return {
    totalCases: cases.length,
    passedCases,
    failedCases: cases.length - passedCases,
    recall: totalExpectedHits ? Number(((totalMatchedHits / totalExpectedHits) * 100).toFixed(1)) : 100,
    matchedHits: totalMatchedHits,
    expectedHits: totalExpectedHits,
    falsePositives: falsePositiveCount,
    fidelityPassed: fidelityPassCount,
    trapCaught,
    trapTotal,
    results
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = runKoreanWordEval();
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`\nUXUIGuard design-word Eval (${report.passedCases}/${report.totalCases} cases passed)`);
    console.log(`Recall: ${report.matchedHits}/${report.expectedHits} (${report.recall}%) | False Positives: ${report.falsePositives} | Fidelity: ${report.fidelityPassed}/${report.totalCases} | Traps: ${report.trapCaught}/${report.trapTotal}\n`);
    for (const r of report.results) {
      const icon = r.passed ? '✔' : '✖';
      console.log(`${icon} [${r.id}] ${r.title} (${r.origScore}→${r.editScore}, verdict=${r.verdict})`);
      for (const f of r.failures) {
        console.log(`    ↳ ${f}`);
      }
    }
    console.log('');
  }
  if (report.failedCases > 0) process.exit(1);
}
