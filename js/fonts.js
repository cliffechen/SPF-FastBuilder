// 字体清单 + 解析缓存 + 文字度量 / 转轮廓
(function () {
  const SPF = (window.SPF = window.SPF || {});

  // files: 字重 -> fonts-data.js 里的键名
  SPF.FONT_FAMILIES = [
    { id: 'arimo', name: 'Arimo（接近 Helvetica）', files: { 400: 'arimo-400', 700: 'arimo-700' } },
    { id: 'inter', name: 'Inter', files: { 400: 'inter-400', 700: 'inter-700', 900: 'inter-900' } },
    { id: 'roboto', name: 'Roboto', files: { 400: 'roboto-400', 700: 'roboto-700', 900: 'roboto-900' } },
    { id: 'archivo', name: 'Archivo', files: { 400: 'archivo-400', 700: 'archivo-700', 900: 'archivo-black-400' } },
    { id: 'source-sans-3', name: 'Source Sans 3', files: { 400: 'source-sans-3-400', 700: 'source-sans-3-700', 900: 'source-sans-3-900' } },
    { id: 'ibm-plex-sans', name: 'IBM Plex Sans', files: { 400: 'ibm-plex-sans-400', 700: 'ibm-plex-sans-700' } },
    { id: 'archivo-narrow', name: 'Archivo Narrow（窄体）', files: { 400: 'archivo-narrow-400', 700: 'archivo-narrow-700' } },
    { id: 'roboto-condensed', name: 'Roboto Condensed（窄体）', files: { 400: 'roboto-condensed-400', 700: 'roboto-condensed-700' } },
    { id: 'barlow-condensed', name: 'Barlow Condensed（窄体）', files: { 400: 'barlow-condensed-400', 700: 'barlow-condensed-700' } },
  ];

  const cache = {};

  function parse(key) {
    if (cache[key]) return cache[key];
    const b64 = SPF.fontData && SPF.fontData[key];
    if (!b64) throw new Error('缺少字体数据: ' + key);
    const bin = atob(b64);
    const buf = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
    return (cache[key] = opentype.parse(buf.buffer));
  }

  // weight: 400 | 700 | 'max'（该字体族最粗的一档）
  SPF.getFont = function (familyId, weight) {
    const fam = SPF.FONT_FAMILIES.find((f) => f.id === familyId) || SPF.FONT_FAMILIES[0];
    const ws = Object.keys(fam.files).map(Number).sort((a, b) => a - b);
    let w;
    if (weight === 'max') w = ws[ws.length - 1];
    else w = ws.reduce((best, x) => (Math.abs(x - weight) < Math.abs(best - weight) ? x : best), ws[0]);
    return parse(fam.files[w]);
  };

  SPF.capHeight = function (font) {
    const os2 = font.tables && font.tables.os2;
    const cap = os2 && os2.sCapHeight ? os2.sCapHeight : font.unitsPerEm * 0.7;
    return cap / font.unitsPerEm;
  };

  // 拉丁子集字体里没有 † ‡ 这两个字形，缺的时候自己画（竖杆 + 横杠），保证所有字体都能出脚注符号
  const DAGGER_ADV = 0.5; // 占位宽度 (em)
  function hasGlyph(font, ch) {
    return font.charToGlyphIndex(ch) > 0;
  }
  function splitDaggers(font, text) {
    if (!/[†‡]/.test(text) || (hasGlyph(font, '†') && hasGlyph(font, '‡'))) return null;
    return text.split(/([†‡])/).filter((p) => p !== '');
  }
  function isDagger(font, p) {
    return (p === '†' || p === '‡') && !hasGlyph(font, p);
  }
  function daggerPath(font, ch, x, y, size) {
    const cap = SPF.capHeight(font) * size;
    const t = size * 0.08;
    const cxm = x + (DAGGER_ADV * size) / 2;
    const bar = size * 0.36;
    const r = (rx, ry, w, h) =>
      'M' + rx.toFixed(2) + ' ' + ry.toFixed(2) + 'h' + w.toFixed(2) + 'v' + h.toFixed(2) + 'h' + (-w).toFixed(2) + 'Z';
    let d = r(cxm - t / 2, y - cap * 1.02, t, cap * 1.02 + size * 0.2);
    d += r(cxm - bar / 2, y - cap * 0.72, bar, t);
    if (ch === '‡') d += r(cxm - bar / 2, y - cap * 0.12, bar, t);
    return d;
  }

  // ls: 字间距，单位 em
  SPF.measure = function (font, text, size, ls) {
    if (!text) return 0;
    const parts = splitDaggers(font, text);
    if (parts) {
      return parts.reduce(
        (w, p, i) => w + (isDagger(font, p) ? DAGGER_ADV * size : SPF.measure(font, p, size, ls)) + (i ? (ls || 0) * size : 0),
        0
      );
    }
    const glyphs = font.stringToGlyphs(text);
    const s = size / font.unitsPerEm;
    let w = 0;
    for (let i = 0; i < glyphs.length; i++) {
      w += (glyphs[i].advanceWidth || 0) * s;
      if (i < glyphs.length - 1) w += font.getKerningValue(glyphs[i], glyphs[i + 1]) * s + (ls || 0) * size;
    }
    return w;
  };

  // 返回 SVG path 的 d 字符串；(x, y) 是基线起点
  SPF.textPath = function (font, text, x, y, size, ls) {
    if (!text) return '';
    const parts = splitDaggers(font, text);
    if (parts) {
      let out = '';
      parts.forEach((p, i) => {
        if (i) x += (ls || 0) * size;
        if (isDagger(font, p)) {
          out += daggerPath(font, p, x, y, size);
          x += DAGGER_ADV * size;
        } else {
          out += SPF.textPath(font, p, x, y, size, ls);
          x += SPF.measure(font, p, size, ls);
        }
      });
      return out;
    }
    const glyphs = font.stringToGlyphs(text);
    const s = size / font.unitsPerEm;
    let d = '';
    for (let i = 0; i < glyphs.length; i++) {
      d += glyphs[i].getPath(x, y, size).toPathData(2);
      x += (glyphs[i].advanceWidth || 0) * s;
      if (i < glyphs.length - 1) x += font.getKerningValue(glyphs[i], glyphs[i + 1]) * s + (ls || 0) * size;
    }
    return d;
  };
})();
