// 粘贴导入：把 Excel 复制的多行（Tab 分隔）或纯文本行拆成成分行
(function () {
  const SPF = (window.SPF = window.SPF || {});

  const UNITS = '(?:billion CFU|million CFU|mcg|µg|μg|ug|mg|kg|g|IU|kcal|cal|mL|ml|CFU)';
  const QUAL = '(?:\\s(?:DFE|RAE|NE|AFU))?';
  const AMT_RE = new RegExp('^(<?\\d[\\d,]*\\.?\\d*)\\s*(' + UNITS + QUAL + ')?$', 'i');
  const DV_RE = /^(<?\d[\d,]*%\*?|†|‡|\*+)$/;
  const LINE_RE = new RegExp(
    '^(.*?)[\\s.…]+(<?\\d[\\d,]*\\.?\\d*)\\s*(' + UNITS + QUAL + ')?(?:\\s+(<?\\d[\\d,]*%\\*?|†|‡|\\*+))?$',
    'i'
  );

  function splitName(raw) {
    let name = String(raw || '').trim();
    let form = '';
    const m = name.match(/^(.*?)\s*\(([^()]*(?:\([^()]*\)[^()]*)*)\)\s*$/);
    if (m && m[1]) {
      name = m[1].trim();
      form = m[2].trim();
    }
    return { name, form };
  }

  function blank() {
    return { name: '', form: '', amount: '', unit: '', dv: '', indent: 0, bold: true, rule: 'thin' };
  }
  SPF.blankRow = blank;

  function finish(row, dvText) {
    // 导入的 %DV 如果和自动计算一致，就留空交给自动计算
    const dv = String(dvText || '').trim();
    if (dv && dv !== SPF.autoDV(row)) row.dv = dv;
    return row;
  }

  SPF.parsePaste = function (text) {
    const rows = [];
    String(text || '').split(/\r?\n/).forEach((line) => {
      if (!line.trim()) return;
      const row = blank();
      const indentMatch = line.match(/^(\s+)/);
      if (indentMatch && indentMatch[1].replace(/\t/g, '  ').length >= 2 && line.indexOf('\t') !== 0) row.indent = 1;

      if (line.indexOf('\t') >= 0) {
        const cells = line.split('\t').map((c) => c.trim());
        const nf = splitName(cells[0]);
        row.name = nf.name;
        row.form = nf.form;
        let dv = '';
        for (let i = 1; i < cells.length; i++) {
          const c = cells[i];
          if (!c) continue;
          const a = c.match(AMT_RE);
          if (DV_RE.test(c)) dv = c;
          else if (a && !row.amount) {
            row.amount = a[1];
            row.unit = a[2] || '';
          } else if (!row.amount && !row.unit && /^[a-zµμ ]+$/i.test(c) && c.length <= 12) {
            row.unit = c; // 单位单独占一格
          } else if (row.amount && !row.unit && /^[a-zµμ ]+$/i.test(c) && c.length <= 12) {
            row.unit = c;
          } else if (!row.form && i === 1) {
            row.form = c.replace(/^\(|\)$/g, '');
          }
        }
        if (!row.name) return;
        rows.push(finish(row, dv));
        return;
      }

      const t = line.trim();
      const m = t.match(LINE_RE);
      if (m && m[1].trim()) {
        const nf = splitName(m[1]);
        row.name = nf.name;
        row.form = nf.form;
        row.amount = m[2];
        row.unit = m[3] || '';
        rows.push(finish(row, m[4]));
      } else {
        const nf = splitName(t);
        row.name = nf.name;
        row.form = nf.form;
        rows.push(row);
      }
    });
    return rows;
  };
})();
