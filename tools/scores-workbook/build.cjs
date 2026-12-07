// Builds the founding-cohort scores workbook (private/cohort-1-scores.xlsx).
// Every per-member sheet uses the same row order as Members: row r is member r.
const ExcelJS = require('exceljs');

const FIRST = 2;
const LAST = 26; // 25 members
const MISTAKE_LAST = 401;
const CATEGORIES = ['security', 'data', 'design', 'testing', 'debugging', 'performance', 'tooling', 'communication'];
const STAGES = ['Judging code', 'Data', 'Choosing tools', 'System design I', 'System design II', 'Troubleshooting', 'Capstone'];

const FONT = { name: 'Arial', size: 10 };
const HEAD = { name: 'Arial', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
const fill = (argb) => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } });
const HEAD_FILL = fill('FF1F3A5F');
const INPUT_FILL = fill('FFFFF8DC');
const CALC_FILL = fill('FFE7E7E7');
const THIN = { style: 'thin', color: { argb: 'FFBFBFBF' } };
const BORDER = { top: THIN, left: THIN, bottom: THIN, right: THIN };

const col = (i) => String.fromCharCode(65 + i); // 0 -> A
const range = (sheet, c, last = LAST) => `${sheet}!$${c}$${FIRST}:$${c}$${last}`;
const weekCols = (start) => Array.from({ length: 8 }, (_, i) => col(start + i)); // w1..w8

// [header, width, kind, dropdown]; kind: input | calc
const SHEETS = {
  Members: [
    ['member_id', 10, 'input'], ['name', 20, 'input'], ['angle', 8, 'input', 'A,B'],
    ['status', 10, 'input', 'Active,Audit,Dropped'], ['consent_reuse', 12, 'input', 'Yes'],
    ['consent_named', 12, 'input', 'Yes,No'], ['consent_claude', 12, 'input', 'Yes,No'],
    ['placement_w0', 12, 'input', 'P1,P2'], ['did_w0', 9, 'calc'], ['placement_w8', 12, 'calc'],
    ['claude_allowed', 20, 'calc'], ['track', 12, 'input', 'TypeScript,.NET'],
  ],
  Submissions: [
    ['member_id', 10, 'calc'], ...weekCols(1).map((_, i) => [`w${i + 1}`, 6, 'input', 'Y']),
    ['count', 7, 'calc'], ['finisher', 9, 'calc'], ['w1_4', 6, 'calc'], ['w5_8', 6, 'calc'],
  ],
  Placement: [
    ['member_id', 10, 'calc'], ['w0_caught', 10, 'input', '0,1,2,3'], ['w8_caught', 10, 'input', '0,1,2,3'],
    ['w0_design', 10, 'input'], ['w8_design', 10, 'input'], ['catch_delta_pts', 14, 'calc'], ['design_delta', 12, 'calc'],
  ],
  Usefulness: [
    ['member_id', 10, 'calc'],
    ...weekCols(1).map((_, i) => [`useful_w${i + 1}`, 10, 'input', '1,2,3,4,5']),
    ...weekCols(9).map((_, i) => [`hard_w${i + 1}`, 9, 'input', '1,2,3,4,5']),
  ],
  Activity: [
    ['member_id', 10, 'calc'], ...weekCols(1).map((_, i) => [`posted_w${i + 1}`, 10, 'input', 'Y']),
    ['act_w1_4', 9, 'calc'], ['act_w5_8', 9, 'calc'],
  ],
  Mistakes: [
    ['member_id', 10, 'input'], ['week', 6, 'input', '0,1,2,3,4,5,6,7,8'],
    ['category', 14, 'input', CATEGORIES.join(',')], ['what I missed', 40, 'input'],
    ['why', 40, 'input'], ['what I will do next time', 40, 'input'],
  ],
  PreSale: [
    ['member_id', 10, 'calc'], ['paid', 8, 'input', 'Yes,No'], ['amount_egp', 12, 'input'],
    ['payment_ref', 16, 'input'], ['counts', 8, 'calc'], ['finisher_paid', 12, 'calc'],
  ],
};

// Formulas for the calc columns of each per-member sheet, by header.
const idFrom = (r) => `IF(Members!A${r}="","",Members!A${r})`;
const CALC = {
  Members: {
    did_w0: (r) => `IF(A${r}="","",IF(AND(Placement!B${r}="",Placement!D${r}=""),"No","Yes"))`,
    placement_w8: (r) => `IF(H${r}="P1","P2",IF(H${r}="P2","P1",""))`,
    claude_allowed: (r) => `IF(A${r}="","",IF(G${r}="Yes","Yes","No - score by hand"))`,
  },
  Submissions: {
    member_id: idFrom,
    count: (r) => `COUNTIF(B${r}:I${r},"Y")`,
    finisher: (r) => `IF(AND(Members!I${r}="Yes",Members!D${r}<>"Audit",J${r}>=6),"Yes","No")`,
    w1_4: (r) => `COUNTIF(B${r}:E${r},"Y")`,
    w5_8: (r) => `COUNTIF(F${r}:I${r},"Y")`,
  },
  Placement: {
    member_id: idFrom,
    catch_delta_pts: (r) => `IF(OR(B${r}="",C${r}=""),"",(C${r}-B${r})/3*100)`,
    design_delta: (r) => `IF(OR(D${r}="",E${r}=""),"",E${r}-D${r})`,
  },
  Usefulness: { member_id: idFrom },
  Activity: {
    member_id: idFrom,
    act_w1_4: (r) => `COUNTIF(B${r}:E${r},"Y")`,
    act_w5_8: (r) => `COUNTIF(F${r}:I${r},"Y")`,
  },
  PreSale: {
    member_id: idFrom,
    counts: (r) => `IF(AND(B${r}="Yes",D${r}<>""),1,0)`,
    finisher_paid: (r) => `IF(AND(E${r}=1,Submissions!K${r}="Yes"),1,0)`,
  },
};

function styleHeader(row) {
  row.eachCell((c) => {
    c.font = HEAD; c.fill = HEAD_FILL; c.border = BORDER;
    c.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  });
  row.height = 30;
}

function addMemberSheet(wb, name) {
  const spec = SHEETS[name];
  const ws = wb.addWorksheet(name, { views: [{ state: 'frozen', xSplit: 1, ySplit: 1 }] });
  ws.columns = spec.map(([h, w]) => ({ header: h, width: w }));
  styleHeader(ws.getRow(1));
  const last = name === 'Mistakes' ? MISTAKE_LAST : LAST;
  for (let r = FIRST; r <= last; r++) {
    spec.forEach(([h, , kind, list], i) => {
      const c = ws.getCell(`${col(i)}${r}`);
      c.font = FONT; c.border = BORDER;
      c.fill = kind === 'calc' ? CALC_FILL : INPUT_FILL;
      if (list) c.dataValidation = { type: 'list', allowBlank: true, formulae: [`"${list}"`] };
      const f = CALC[name]?.[h];
      if (f) c.value = { formula: f(r) };
    });
  }
  return ws;
}

function addSummary(wb) {
  const s = wb.addWorksheet('Summary', { views: [{ state: 'frozen', ySplit: 1 }] });
  s.columns = [
    { header: 'key', width: 26 }, { header: 'Measure', width: 46 }, { header: 'Result', width: 12 },
    { header: 'Target', width: 10 }, { header: 'Status', width: 10 }, { header: 'How it is counted', width: 60 },
    { header: 'rank helper', width: 10 },
  ];
  styleHeader(s.getRow(1));
  const at = {};
  let r = 2;
  const put = (key, label, formula, { target = null, fmt = '0', note = '', status = target !== null } = {}) => {
    at[key] = r;
    s.getCell(`A${r}`).value = key;
    s.getCell(`B${r}`).value = label;
    s.getCell(`C${r}`).value = { formula: formula(at) };
    s.getCell(`C${r}`).numFmt = fmt;
    if (target !== null) { s.getCell(`D${r}`).value = target; s.getCell(`D${r}`).numFmt = fmt; }
    if (status) s.getCell(`E${r}`).value = { formula: `IF(C${r}="","no data",IF(C${r}>=D${r},"PASS","not yet"))` };
    s.getCell(`F${r}`).value = note;
    r++;
  };
  const title = (text) => { s.getCell(`B${r}`).value = text; s.getCell(`B${r}`).font = { ...FONT, bold: true }; r++; };
  const M = (c) => range('Members', c);

  put('w0_members', 'Members who did week 0', () => `COUNTIF(${M('I')},"Yes")`, { note: 'Denominator for every rate' });
  put('finishers', 'Finishers (6+ of 8 weeks submitted)', () => `COUNTIF(${range('Submissions', 'K')},"Yes")`);
  put('completion', 'Completion', (a) => `IF(C${a.w0_members}=0,"",C${a.finishers}/C${a.w0_members})`,
    { target: 0.6, fmt: '0%', note: 'Finishers / members who did week 0' });
  put('submit_rate_w1_4', 'Submission rate, weeks 1-4', (a) => `IF(C${a.w0_members}=0,"",SUMIF(${M('I')},"Yes",${range('Submissions', 'L')})/(C${a.w0_members}*4))`,
    { fmt: '0%', note: 'Before Ramadan' });
  put('submit_rate_w5_8', 'Submission rate, weeks 5-8', (a) => `IF(C${a.w0_members}=0,"",SUMIF(${M('I')},"Yes",${range('Submissions', 'M')})/(C${a.w0_members}*4))`,
    { fmt: '0%', note: 'During Ramadan' });
  const avg = (c) => `IF(COUNT(${range('Placement', c)})=0,"",SUM(${range('Placement', c)})/COUNT(${range('Placement', c)}))`;
  put('catch_delta_avg', 'Daily Diff catch rate change (points)', () => avg('F'),
    { target: 15, fmt: '0.0', note: 'Average of (w8 - w0 caught) / 3 x 100, members with both' });
  put('design_delta_avg', 'Design rubric change (of 10)', () => avg('G'), { target: 3, fmt: '0.0', note: 'Average of w8 - w0 design' });
  put('presale_payments', 'Pre-sale payments', () => `SUM(${range('PreSale', 'E')})`,
    { target: 5, note: 'paid = Yes AND a payment reference' });
  put('presale_share_of_finishers', 'Finishers who paid / finishers', (a) => `IF(C${a.finishers}=0,"",SUM(${range('PreSale', 'F')})/C${a.finishers})`,
    { target: 0.25, fmt: '0%' });
  put('activity_w6', 'Posted in the group, week 6', (a) => `IF(C${a.w0_members}=0,"",COUNTIFS(${M('I')},"Yes",${range('Activity', 'G')},"Y")/C${a.w0_members})`,
    { target: 0.5, fmt: '0%' });
  put('activity_w1_4', 'Activity rate, weeks 1-4', (a) => `IF(C${a.w0_members}=0,"",SUMIF(${M('I')},"Yes",${range('Activity', 'J')})/(C${a.w0_members}*4))`, { fmt: '0%' });
  put('activity_w5_8', 'Activity rate, weeks 5-8', (a) => `IF(C${a.w0_members}=0,"",SUMIF(${M('I')},"Yes",${range('Activity', 'K')})/(C${a.w0_members}*4))`, { fmt: '0%' });
  const gap = (track) => `ABS(COUNTIFS(${M('H')},"P1",${M('L')},"${track}")-COUNTIFS(${M('H')},"P2",${M('L')},"${track}"))`;
  const placed = `(COUNTIF(${M('H')},"P1")+COUNTIF(${M('H')},"P2"))`;
  const known = ['TypeScript', '.NET'].flatMap((t) => ['P1', 'P2'].map((p) => `COUNTIFS(${M('H')},"${p}",${M('L')},"${t}")`)).join('+');
  put('p1_p2_balanced', 'Placement forms balanced (P1 vs P2, per track)', () => `IF(${placed}<>${known},"Check tracks",IF(AND(${gap('TypeScript')}<=1,${gap('.NET')}<=1),"OK","Unbalanced"))`,
    { note: 'Within each track, assigned P1 and P2 differ by at most 1. "Check tracks": a placed member has no valid track (TypeScript or .NET)' });

  title('Usefulness by stage (average, 1-5)');
  STAGES.forEach((stage, i) => {
    const c = col(1 + i);
    put(`useful_w${i + 1}`, stage, () => `IF(COUNT(${range('Usefulness', c)})=0,"",SUM(${range('Usefulness', c)})/COUNT(${range('Usefulness', c)}))`,
      { fmt: '0.0', note: `Week ${i + 1}` });
    s.getCell(`G${r - 1}`).value = { formula: `IF(C${r - 1}="","",C${r - 1}-ROW()/100000)` };
  });
  const u1 = at.useful_w1, u7 = at.useful_w7;
  title('Difficulty by stage (average, 1-5), kept separate from usefulness');
  STAGES.forEach((stage, i) => {
    const c = col(9 + i);
    put(`hard_w${i + 1}`, stage, () => `IF(COUNT(${range('Usefulness', c)})=0,"",SUM(${range('Usefulness', c)})/COUNT(${range('Usefulness', c)}))`,
      { fmt: '0.0', note: `Week ${i + 1}` });
  });
  const top = (n) => () => `IFERROR(INDEX($B$${u1}:$B$${u7},MATCH(LARGE($G$${u1}:$G$${u7},${n}),$G$${u1}:$G$${u7},0)),"")`;
  put('top_stage_1', 'Most useful stage', top(1), { note: 'Ties go to the earlier week' });
  put('top_stage_2', 'Second most useful stage', top(2));
  put('override_candidate', 'Override candidate', (a) =>
    `IF(OR(C${a.top_stage_1}="",C${u1}=""),"",IF(AND(C${a.top_stage_1}<>"Judging code",INDEX($C$${u1}:$C$${u7},MATCH(C${a.top_stage_1},$B$${u1}:$B$${u7},0))-C${u1}>=0.5),C${a.top_stage_1},"none"))`,
    { note: 'Top stage if it beats Judging code by 0.5+; "shows improvement" is judged in the decision doc' });

  title('Mistakes by category');
  CATEGORIES.forEach((cat) => put(`mistakes_${cat}`, cat, () => `COUNTIF(${range('Mistakes', 'C', MISTAKE_LAST)},"${cat}")`));

  s.eachRow((row, rn) => {
    if (rn === 1) return;
    row.eachCell({ includeEmpty: true }, (c, cn) => {
      if (cn > 7) return;
      c.font = cn === 1 ? { ...FONT, color: { argb: 'FF808080' } } : { ...FONT, ...(c.font?.bold ? { bold: true } : {}) };
      if (cn === 3 || cn === 5) c.fill = CALC_FILL;
    });
  });
}

function addHowTo(wb) {
  const how = wb.addWorksheet('How to use');
  how.getColumn(1).width = 110;
  [
    ['Buildwise founding cohort: scores (PRIVATE, never commit)', { bold: true, size: 14 }],
    [''],
    ['1. Type each member once on Members (member_id M01-M25). Every other sheet fills member_id itself.'],
    ['2. NEVER sort one sheet on its own: row r is the same member on every sheet.'],
    ['3. Edit only cream cells. Grey cells are formulas.'],
    ['4. Submissions: Y for each week submitted. Placement: week 0 and week 8 scores (caught 0-3, design 0-10).'],
    ['5. Usefulness and difficulty come from the weekly 1-5 questions; keep them separate.'],
    ['6. Pre-sale: a payment counts only with paid = Yes AND a payment reference.'],
    ['7. Before sending work to Claude, check Members > claude_allowed.'],
    ['8. Summary holds every bar from the design doc; the decision doc reads from it.'],
    [''],
    ['Example Members row (format only, not counted): M01 | Mariam H. | B | Active | Yes | No | Yes | P1 | (formulas) | TypeScript', { italic: true, color: { argb: 'FF595959' } }],
  ].forEach(([t, f = {}], i) => {
    const c = how.getCell(`A${i + 1}`);
    c.value = t; c.font = { ...FONT, ...f };
  });
}

function fillSample(wb, sample) {
  const rowOf = {};
  sample.members.forEach((m, i) => {
    const r = FIRST + i;
    rowOf[m.id] = r;
    const ws = wb.getWorksheet('Members');
    ['id', 'name', 'angle', 'status', 'consent_reuse', 'consent_named', 'consent_claude', 'placement_w0']
      .forEach((k, j) => { ws.getCell(`${col(j)}${r}`).value = m[k]; });
    if (m.track) ws.getCell(`L${r}`).value = m.track;
  });
  for (const [id, weeks] of Object.entries(sample.submissions ?? {})) {
    weeks.forEach((w) => { wb.getWorksheet('Submissions').getCell(`${col(w)}${rowOf[id]}`).value = 'Y'; });
  }
  for (const [id, p] of Object.entries(sample.placement ?? {})) {
    const ws = wb.getWorksheet('Placement');
    ['w0_caught', 'w8_caught', 'w0_design', 'w8_design'].forEach((k, j) => {
      if (p[k] !== undefined) ws.getCell(`${col(1 + j)}${rowOf[id]}`).value = p[k];
    });
  }
  for (const [id, byWeek] of Object.entries(sample.usefulness ?? {})) {
    for (const [w, val] of Object.entries(byWeek)) wb.getWorksheet('Usefulness').getCell(`${col(Number(w))}${rowOf[id]}`).value = val;
  }
  for (const [id, weeks] of Object.entries(sample.activity ?? {})) {
    weeks.forEach((w) => { wb.getWorksheet('Activity').getCell(`${col(w)}${rowOf[id]}`).value = 'Y'; });
  }
  (sample.mistakes ?? []).forEach((m, i) => {
    const ws = wb.getWorksheet('Mistakes');
    ws.getCell(`A${FIRST + i}`).value = m.member_id;
    ws.getCell(`B${FIRST + i}`).value = m.week;
    ws.getCell(`C${FIRST + i}`).value = m.category;
  });
  for (const [id, p] of Object.entries(sample.presale ?? {})) {
    const ws = wb.getWorksheet('PreSale');
    if (p.paid !== undefined) ws.getCell(`B${rowOf[id]}`).value = p.paid;
    if (p.amount_egp !== undefined) ws.getCell(`C${rowOf[id]}`).value = p.amount_egp;
    if (p.payment_ref !== undefined) ws.getCell(`D${rowOf[id]}`).value = p.payment_ref;
  }
}

async function buildWorkbook(outPath, sample) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Buildwise';
  wb.calcProperties.fullCalcOnLoad = true;
  addHowTo(wb);
  for (const name of Object.keys(SHEETS)) addMemberSheet(wb, name);
  addSummary(wb);
  if (sample) fillSample(wb, sample);
  await wb.xlsx.writeFile(outPath);
}

module.exports = { buildWorkbook, CATEGORIES, STAGES };

if (require.main === module) {
  const out = process.argv[2];
  if (!out) { console.error('usage: node build.cjs <out.xlsx>'); process.exit(2); }
  buildWorkbook(out).then(() => console.log('wrote', out));
}
