// 工作台：状态、编辑表格、控制栏、实时预览、本地自动保存
(function () {
  const SPF = window.SPF;
  const KEY = 'spf-fastbuilder-v1';
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));

  function row(name, form, amount, unit, extra) {
    return Object.assign(SPF.blankRow(), { name, form, amount, unit }, extra || {});
  }
  const SAMPLE_DOC = {
    productName: 'GHK-Cu Softgels',
    title: 'Supplement Facts',
    servingSize: '2 Softgels',
    servings: '45',
    rows: [
      row('Vitamin C', 'as Ascorbic Acid', '90', 'mg'),
      row('Biotin', 'as D-Biotin', '300', 'mcg'),
      row('GHK-Cu', 'Copper Peptide', '240', 'mcg'),
      row('Hydrolyzed Collagen Peptides', 'Type I & III', '250', 'mg'),
      row('Hyaluronic Acid', 'as Sodium Hyaluronate', '120', 'mg'),
    ],
    footDagger: 'Daily Value not established.',
    footStar: 'Percent Daily Values are based on a 2,000 calorie diet.',
    otherLabel: 'Other Ingredients:',
    other: 'Maltitol, Purified Water, Gelatin, Citric Acid Monohydrate, Sodium Citrate, Natural Flavoring (Grapefruit Flavor), Corn Starch, Carnauba Wax.',
    allergen: '',
    otherPos: 'outside',
  };
  function emptyDoc() {
    return Object.assign(JSON.parse(JSON.stringify(SAMPLE_DOC)), {
      productName: '', servingSize: '', servings: '', other: '', rows: [SPF.blankRow()],
    });
  }
  // 切换版式时跟着版式走的设置
  function templateDefaults(id) {
    const T = SPF.getTemplate(id);
    return {
      template: T.id, titleFont: T.titleFont, bodyFont: T.bodyFont, width: T.width,
      border: T.border, borderW: T.borderW, formNewLine: T.formNewLine,
    };
  }
  function defaultStyle(id) {
    return Object.assign(templateDefaults(id), {
      scale: 1, lineGap: 1, color: '#000000', pngScale: 3, previewBg: 'light', zoom: 1,
    });
  }

  let state;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && saved.doc && saved.style) state = saved;
  } catch (e) { /* 本地存储不可用就用默认值 */ }
  if (!state) state = { doc: JSON.parse(JSON.stringify(SAMPLE_DOC)), style: defaultStyle('canva') };
  state.doc = Object.assign(emptyDoc(), state.doc);
  state.style = Object.assign(defaultStyle(state.style.template), state.style);

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* 忽略 */ }
  }

  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
  }

  // ---------- 预览 ----------
  let lay = null;
  function refresh() {
    const st = state.style;
    const warn = [];
    try {
      lay = SPF.layout(state.doc, st);
      $('#preview').innerHTML = SPF.toSVG(lay, st.color, st.zoom);
      $('#sizeInfo').textContent =
        '导出尺寸 ' + Math.round(lay.w * st.pngScale) + ' × ' + Math.round(lay.h * st.pngScale) + ' px';
    } catch (e) {
      lay = null;
      warn.push('排版出错：' + e.message);
    }
    $('#previewWrap').className = 'preview-wrap bg-' + st.previewBg;

    const d = state.doc;
    if (!String(d.servingSize).trim()) warn.push('还没填 Serving Size');
    if (!String(d.servings).trim()) warn.push('还没填 Servings Per Container');
    d.rows.forEach((r, i) => {
      if (String(r.amount).trim() && !String(r.unit).trim() && !/calories/i.test(r.name))
        warn.push('第 ' + (i + 1) + ' 行「' + (r.name || '未命名') + '」有含量但没有单位');
      if (String(r.amount).trim() && !String(r.dv).trim() && SPF.autoDV(r) === '' && !/calories|sugars|trans fat/i.test(r.name))
        warn.push('第 ' + (i + 1) + ' 行「' + (r.name || '未命名') + '」的单位无法自动换算 %DV，请手填');
    });
    $('#warnings').innerHTML = '';
    warn.forEach((w) => {
      const li = document.createElement('li');
      li.textContent = w;
      $('#warnings').appendChild(li);
    });
    save();
  }

  // ---------- 成分表格 ----------
  function updateDvPlaceholders() {
    $$('#rowsBody tr').forEach((tr, i) => {
      const r = state.doc.rows[i];
      if (!r) return;
      const auto = SPF.autoDV(r);
      $('.c-dv input', tr).placeholder = auto ? '自动 ' + auto : '';
    });
  }
  function renderRows() {
    const body = $('#rowsBody');
    body.innerHTML = '';
    state.doc.rows.forEach((r, i) => {
      const tr = document.createElement('tr');
      if (r.indent) tr.className = 'indented';
      const cell = (cls, el) => {
        const td = document.createElement('td');
        td.className = cls;
        [].concat(el).forEach((e) => td.appendChild(e));
        tr.appendChild(td);
        return td;
      };
      const input = (field, ph) => {
        const el = document.createElement('input');
        el.value = r[field] || '';
        if (ph) el.placeholder = ph;
        el.addEventListener('input', () => {
          r[field] = el.value;
          updateDvPlaceholders();
          refresh();
        });
        return el;
      };
      const btn = (txt, title, fn, cls) => {
        const b = document.createElement('button');
        b.textContent = txt;
        b.title = title;
        if (cls) b.className = cls;
        b.addEventListener('click', () => { fn(); renderRows(); refresh(); });
        return b;
      };
      cell('c-name', input('name', '成分名'));
      cell('c-form', input('form', 'as …'));
      cell('c-amt', input('amount'));
      cell('c-unit', input('unit', 'mg'));
      const dv = input('dv');
      dv.className = 'auto';
      cell('c-dv', dv);
      cell('c-ind', [
        btn('←', '减少缩进', () => { r.indent = Math.max(0, (r.indent || 0) - 1); }),
        btn('→', '增加缩进（混合物的子成分）', () => { r.indent = Math.min(3, (r.indent || 0) + 1); }),
      ]);
      const bold = document.createElement('input');
      bold.type = 'checkbox';
      bold.checked = !!r.bold;
      bold.addEventListener('change', () => { r.bold = bold.checked; refresh(); });
      cell('c-bold', bold);
      const rule = document.createElement('select');
      [['thin', '细线'], ['thick', '粗线'], ['none', '无']].forEach(([v, t]) => {
        const o = document.createElement('option');
        o.value = v; o.textContent = t;
        rule.appendChild(o);
      });
      rule.value = r.rule || 'thin';
      rule.addEventListener('change', () => { r.rule = rule.value; refresh(); });
      cell('c-rule', rule);
      const rows = state.doc.rows;
      cell('c-ops', [
        btn('↑', '上移', () => { if (i > 0) rows.splice(i - 1, 0, rows.splice(i, 1)[0]); }),
        btn('↓', '下移', () => { if (i < rows.length - 1) rows.splice(i + 1, 0, rows.splice(i, 1)[0]); }),
        btn('✕', '删除这一行', () => { rows.splice(i, 1); }, 'del'),
      ]);
      body.appendChild(tr);
    });
    updateDvPlaceholders();
  }

  // ---------- 通用字段绑定 ----------
  function readEl(el) {
    const type = el.dataset.type;
    if (type === 'bool') return el.checked;
    if (type === 'num') {
      const n = parseFloat(el.value);
      return isNaN(n) ? null : n;
    }
    return el.value;
  }
  function writeEl(el, v) {
    if (el.dataset.type === 'bool') el.checked = !!v;
    else el.value = v == null ? '' : v;
  }
  function syncControls() {
    $$('[data-doc]').forEach((el) => writeEl(el, state.doc[el.dataset.doc]));
    $$('[data-style]').forEach((el) => writeEl(el, state.style[el.dataset.style]));
  }
  function loadAll() {
    syncControls();
    renderRows();
    refresh();
  }

  // 下拉选项
  SPF.TEMPLATES.forEach((t) => {
    const o = document.createElement('option');
    o.value = t.id; o.textContent = t.name;
    $('#selTemplate').appendChild(o);
  });
  $$('.font-select').forEach((sel) => {
    SPF.FONT_FAMILIES.forEach((f) => {
      const o = document.createElement('option');
      o.value = f.id; o.textContent = f.name;
      sel.appendChild(o);
    });
  });

  $$('[data-doc]').forEach((el) => {
    el.addEventListener('input', () => { state.doc[el.dataset.doc] = readEl(el); refresh(); });
  });
  $$('[data-style]').forEach((el) => {
    const handler = () => {
      const key = el.dataset.style;
      const v = readEl(el);
      if (v === null) return; // 数字框正在输入中
      state.style[key] = v;
      if (key === 'template') {
        Object.assign(state.style, templateDefaults(v));
        syncControls();
      }
      refresh();
    };
    el.addEventListener('input', handler);
    el.addEventListener('change', handler);
  });
  $$('.swatch').forEach((b) => {
    b.addEventListener('click', () => {
      state.style.color = b.dataset.color;
      // 白字在浅色背景上看不见，自动换预览背景
      if (b.dataset.color === '#ffffff' && /light|white/.test(state.style.previewBg)) state.style.previewBg = 'dark';
      if (b.dataset.color === '#000000' && /dark|black/.test(state.style.previewBg)) state.style.previewBg = 'light';
      syncControls();
      refresh();
    });
  });

  // ---------- 行操作 ----------
  $('#btnAddRow').addEventListener('click', () => {
    state.doc.rows.push(SPF.blankRow());
    renderRows();
    refresh();
    const inputs = $$('#rowsBody tr:last-child input');
    if (inputs[0]) inputs[0].focus();
  });

  // ---------- 粘贴导入 ----------
  const dlg = $('#pasteDlg');
  let parsed = [];
  function renderPastePreview() {
    parsed = SPF.parsePaste($('#pasteText').value);
    const body = $('#pastePreview');
    body.innerHTML = '';
    parsed.forEach((r) => {
      const tr = document.createElement('tr');
      [r.name, r.form, r.amount, r.unit, r.dv || (SPF.autoDV(r) ? '自动 ' + SPF.autoDV(r) : '')].forEach((v) => {
        const td = document.createElement('td');
        td.textContent = v;
        tr.appendChild(td);
      });
      body.appendChild(tr);
    });
  }
  $('#btnPaste').addEventListener('click', () => {
    $('#pasteText').value = '';
    renderPastePreview();
    dlg.showModal();
  });
  $('#pasteText').addEventListener('input', renderPastePreview);
  $('#pasteCancel').addEventListener('click', () => dlg.close());
  function applyPaste(replace) {
    if (!parsed.length) { toast('没有识别到成分行'); return; }
    const keep = replace ? [] : state.doc.rows.filter((r) => r.name || r.amount);
    state.doc.rows = keep.concat(parsed);
    dlg.close();
    renderRows();
    refresh();
    toast('已导入 ' + parsed.length + ' 行');
  }
  $('#pasteAppend').addEventListener('click', () => applyPaste(false));
  $('#pasteReplace').addEventListener('click', () => applyPaste(true));

  // ---------- 导出 ----------
  function fileBase() {
    const name = String(state.doc.productName || '').trim().replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, '-') || 'supplement-facts';
    return name + '_' + state.style.template;
  }
  $('#btnPNG').addEventListener('click', () => {
    if (!lay) return;
    const s = state.style.pngScale;
    SPF.toPNGBlob(lay, state.style.color, s)
      .then((b) => { SPF.download(b, fileBase() + '_' + s + 'x.png'); toast('PNG 已下载'); })
      .catch((e) => toast(e.message));
  });
  $('#btnCopy').addEventListener('click', () => {
    if (!lay) return;
    SPF.copyPNG(lay, state.style.color, state.style.pngScale)
      .then(() => toast('已复制，到 Canva 里按 Ctrl+V 粘贴'))
      .catch((e) => toast('复制失败：' + e.message));
  });
  $('#btnSVG').addEventListener('click', () => {
    if (!lay) return;
    const svg = SPF.toSVG(lay, state.style.color, 1);
    SPF.download(new Blob([svg], { type: 'image/svg+xml' }), fileBase() + '.svg');
    toast('SVG 已下载');
  });

  // ---------- 配方 ----------
  $('#btnSaveRecipe').addEventListener('click', () => {
    SPF.download(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }), fileBase() + '.spf.json');
  });
  $('#btnLoadRecipe').addEventListener('click', () => $('#fileRecipe').click());
  $('#fileRecipe').addEventListener('change', (ev) => {
    const file = ev.target.files[0];
    if (!file) return;
    const fr = new FileReader();
    fr.onload = () => {
      try {
        const data = JSON.parse(fr.result);
        if (!data.doc || !Array.isArray(data.doc.rows)) throw new Error('不是 SPF 配方文件');
        state.doc = Object.assign(emptyDoc(), data.doc);
        if (data.style) state.style = Object.assign(defaultStyle(data.style.template), data.style);
        loadAll();
        toast('配方已载入');
      } catch (e) {
        toast('载入失败：' + e.message);
      }
    };
    fr.readAsText(file);
    ev.target.value = '';
  });
  $('#btnSample').addEventListener('click', () => {
    if (!confirm('用示例内容替换当前成分表？')) return;
    state.doc = JSON.parse(JSON.stringify(SAMPLE_DOC));
    loadAll();
  });
  $('#btnClear').addEventListener('click', () => {
    if (!confirm('清空当前所有内容？')) return;
    state.doc = emptyDoc();
    loadAll();
  });

  loadAll();
  SPF._state = () => state; // 调试用
})();
