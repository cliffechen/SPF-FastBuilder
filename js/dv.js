// FDA Daily Value（2016 版，成人及 4 岁以上儿童，21 CFR 101.9(c)(8)(iv) 与 (c)(9)）
// 只在成分名与下表别名“完全一致”时自动计算，避免把 “Magnesium Glycinate 500 mg”（化合物重量）误算成元素镁。
(function () {
  const SPF = (window.SPF = window.SPF || {});

  // dv 统一以 mcg 计；macro=true 的项 %DV 带 *（基于 2,000 卡路里）
  const G = 1e6, MG = 1e3;
  const TABLE = [
    { n: ['vitamin a'], dv: 900 },
    { n: ['vitamin c'], dv: 90 * MG },
    { n: ['vitamin d', 'vitamin d3', 'vitamin d2'], dv: 20, iu: 0.025 },
    { n: ['vitamin e'], dv: 15 * MG },
    { n: ['vitamin k', 'vitamin k1', 'vitamin k2'], dv: 120 },
    { n: ['thiamin', 'thiamine', 'vitamin b1'], dv: 1.2 * MG },
    { n: ['riboflavin', 'vitamin b2'], dv: 1.3 * MG },
    { n: ['niacin', 'vitamin b3'], dv: 16 * MG },
    { n: ['vitamin b6'], dv: 1.7 * MG },
    { n: ['folate', 'folic acid'], dv: 400 },
    { n: ['vitamin b12'], dv: 2.4 },
    { n: ['biotin'], dv: 30 },
    { n: ['pantothenic acid', 'vitamin b5'], dv: 5 * MG },
    { n: ['choline'], dv: 550 * MG },
    { n: ['calcium'], dv: 1300 * MG },
    { n: ['iron'], dv: 18 * MG },
    { n: ['phosphorus'], dv: 1250 * MG },
    { n: ['iodine'], dv: 150 },
    { n: ['magnesium'], dv: 420 * MG },
    { n: ['zinc'], dv: 11 * MG },
    { n: ['selenium'], dv: 55 },
    { n: ['copper'], dv: 0.9 * MG },
    { n: ['manganese'], dv: 2.3 * MG },
    { n: ['chromium'], dv: 35 },
    { n: ['molybdenum'], dv: 45 },
    { n: ['chloride'], dv: 2300 * MG },
    { n: ['potassium'], dv: 4700 * MG },
    { n: ['sodium'], dv: 2300 * MG },
    { n: ['total fat', 'fat'], dv: 78 * G, macro: true },
    { n: ['saturated fat'], dv: 20 * G, macro: true },
    { n: ['cholesterol'], dv: 300 * MG, macro: true },
    { n: ['total carbohydrate', 'total carbohydrates', 'carbohydrate', 'carbohydrates'], dv: 275 * G, macro: true },
    { n: ['dietary fiber', 'fiber'], dv: 28 * G, macro: true },
    { n: ['added sugars', 'includes added sugars'], dv: 50 * G, macro: true },
    { n: ['protein'], dv: 50 * G, macro: true },
  ];
  // 这些行按规定不标 %DV，也不标 †
  const NO_DV = ['calories', 'calories from fat', 'total sugars', 'sugars', 'trans fat'];

  const UNIT = { g: G, mg: MG, mcg: 1, 'µg': 1, 'μg': 1, ug: 1 };

  function norm(s) {
    return String(s || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function parseAmount(s) {
    const m = String(s || '').replace(/,/g, '').match(/-?\d*\.?\d+/);
    return m ? parseFloat(m[0]) : NaN;
  }

  // 返回要显示在 %DV 列的文字：'100%' / '<1%' / '3%*' / '†' / ''
  SPF.autoDV = function (row) {
    const name = norm(row.name);
    const amount = parseAmount(row.amount);
    if (!name || isNaN(amount)) return '';
    if (NO_DV.indexOf(name) >= 0) return '';
    const entry = TABLE.find((e) => e.n.indexOf(name) >= 0);
    if (!entry) return '†';
    const unit = String(row.unit || '').trim().split(/\s+/)[0].toLowerCase();
    let mcg;
    if (unit === 'iu') {
      if (!entry.iu) return '';
      mcg = amount * entry.iu;
    } else if (UNIT[unit]) {
      mcg = amount * UNIT[unit];
    } else {
      return '';
    }
    const pct = (mcg / entry.dv) * 100;
    let txt;
    if (pct > 0 && pct < 1) txt = '<1%';
    else txt = Math.round(pct).toLocaleString('en-US') + '%';
    return entry.macro ? txt + '*' : txt;
  };

  // 实际显示的 %DV：手填优先；手填 "-" 表示强制留空
  SPF.displayDV = function (row) {
    const manual = String(row.dv || '').trim();
    if (manual === '-') return '';
    if (manual) return manual;
    return SPF.autoDV(row);
  };

  SPF.displayAmount = function (row) {
    const a = String(row.amount || '').trim();
    const u = String(row.unit || '').trim();
    return a && u ? a + ' ' + u : a || '';
  };
})();
