// Builds the workbook with sample data and evaluates every formula with HyperFormula.
const { test, before } = require('node:test');
const assert = require('node:assert/strict');
const os = require('node:os');
const path = require('node:path');
const ExcelJS = require('exceljs');
const { HyperFormula } = require('hyperformula');
const { buildWorkbook } = require('./build.cjs');

const SAMPLE = {
  members: [
    { id: 'M1', name: 'Test One', angle: 'A', status: 'Active', consent_reuse: 'Yes', consent_named: 'No', consent_claude: 'Yes', placement_w0: 'P1' },
    { id: 'M2', name: 'Test Two', angle: 'B', status: 'Audit', consent_reuse: 'Yes', consent_named: 'No', consent_claude: 'Yes', placement_w0: 'P2' },
    { id: 'M3', name: 'Test Three', angle: 'B', status: 'Active', consent_reuse: 'Yes', consent_named: 'Yes', consent_claude: 'No', placement_w0: 'P1' },
    { id: 'M4', name: 'Test Four', angle: 'A', status: 'Dropped', consent_reuse: 'Yes', consent_named: 'No', consent_claude: 'No', placement_w0: 'P2' },
  ],
  submissions: { M1: [1, 2, 3, 4, 5, 6, 7, 8], M2: [1, 2, 3, 4, 5], M3: [1, 2, 3, 4, 5, 6] },
  placement: {
    M1: { w0_caught: 1, w8_caught: 3, w0_design: 4, w8_design: 8 },
    M2: { w0_caught: 1, w0_design: 3 },
    M3: { w0_caught: 2, w8_caught: 2, w0_design: 5, w8_design: 6 },
  },
  usefulness: { M1: { 1: 3, 2: 5, 4: 2 }, M3: { 1: 3, 2: 3 } },
  activity: { M1: [6] },
  mistakes: [
    { member_id: 'M1', week: 1, category: 'security' },
    { member_id: 'M3', week: 1, category: 'security' },
    { member_id: 'M1', week: 2, category: 'data' },
  ],
  presale: { M1: { paid: 'Yes', amount_egp: 1500, payment_ref: 'IP-123' }, M3: { paid: 'Yes', amount_egp: 1500 } },
};

let hf, sheets;

function toArrays(ws) {
  const out = [];
  ws.eachRow({ includeEmpty: true }, (row, rn) => {
    const arr = [];
    row.eachCell({ includeEmpty: true }, (cell, cn) => {
      const val = cell.value;
      arr[cn - 1] = val && typeof val === 'object' && 'formula' in val ? `=${val.formula}` : val ?? null;
    });
    out[rn - 1] = arr;
  });
  return Array.from(out, (r) => Array.from(r ?? [], (x) => x ?? null));
}

before(async () => {
  const out = path.join(os.tmpdir(), `buildwise-scores-${process.pid}.xlsx`);
  await buildWorkbook(out, SAMPLE);
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(out);
  sheets = {};
  for (const name of ['Members', 'Submissions', 'Placement', 'Usefulness', 'Activity', 'Mistakes', 'PreSale', 'Summary']) {
    sheets[name] = toArrays(wb.getWorksheet(name));
  }
  hf = HyperFormula.buildFromSheets(sheets, { licenseKey: 'gpl-v3' });
});

// Summary: value in column C of the row whose column A is `key`.
// Other sheets: value under header `key` in the row whose column A is `rowKey`.
function v(sheet, key, rowKey) {
  const id = hf.getSheetId(sheet);
  const vals = hf.getSheetValues(id);
  if (sheet === 'Summary') {
    const r = vals.findIndex((row) => row[0] === key);
    assert.ok(r >= 0, `Summary key ${key}`);
    return vals[r][2];
  }
  const c = vals[0].indexOf(key);
  const r = vals.findIndex((row) => row[0] === rowKey);
  assert.ok(c >= 0 && r >= 0, `${sheet} ${key} ${rowKey}`);
  return vals[r][c];
}
const round = (x, d) => Math.round(x * 10 ** d) / 10 ** d;

test('no formula errors on any sheet', () => {
  const errors = [];
  for (const name of Object.keys(sheets)) {
    hf.getSheetValues(hf.getSheetId(name)).forEach((row, ri) => row.forEach((x, ci) => {
      if (x && typeof x === 'object' && x.type) errors.push(`${name}!R${ri + 1}C${ci + 1} ${x.type}`);
    }));
  }
  assert.deepEqual(errors, []);
});

test('completion counts finishers among members who did week 0', () => {
  assert.equal(round(v('Summary', 'completion'), 6), round(2 / 3, 6)); // HyperFormula keeps 11 digits
});

test('submission rate is split into weeks 1-4 and 5-8', () => {
  assert.equal(v('Summary', 'submit_rate_w1_4'), 1);
  assert.equal(round(v('Summary', 'submit_rate_w5_8'), 3), 0.583);
});

test('improvement averages only members with both placements', () => {
  assert.equal(round(v('Summary', 'catch_delta_avg'), 1), 33.3);
  assert.equal(v('Summary', 'design_delta_avg'), 2.5);
});

test('pre-sale counts only payments with a reference', () => {
  assert.equal(v('Summary', 'presale_payments'), 1);
  assert.equal(v('Summary', 'presale_share_of_finishers'), 0.5);
});

test('activity is reported for week 6 and split by half', () => {
  assert.equal(round(v('Summary', 'activity_w6'), 3), 0.333);
  assert.equal(v('Summary', 'activity_w1_4'), 0);
  assert.equal(round(v('Summary', 'activity_w5_8'), 3), 0.083);
});

test('top stages and override candidate come from usefulness', () => {
  assert.equal(v('Summary', 'top_stage_1'), 'Data');
  assert.equal(v('Summary', 'top_stage_2'), 'Judging code');
  assert.equal(v('Summary', 'override_candidate'), 'Data');
});

test('placement forms are balanced and week 8 gets the other form', () => {
  assert.equal(v('Summary', 'p1_p2_balanced'), 'OK');
  assert.equal(v('Members', 'placement_w8', 'M1'), 'P2');
  assert.equal(v('Members', 'placement_w8', 'M2'), 'P1');
});

test('Claude scoring follows consent', () => {
  assert.equal(v('Members', 'claude_allowed', 'M1'), 'Yes');
  assert.equal(v('Members', 'claude_allowed', 'M3'), 'No - score by hand');
});

test('mistakes are counted per category', () => {
  assert.equal(v('Summary', 'mistakes_security'), 2);
  assert.equal(v('Summary', 'mistakes_data'), 1);
  assert.equal(v('Summary', 'mistakes_testing'), 0);
});
