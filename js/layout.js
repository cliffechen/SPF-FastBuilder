// 排版引擎：doc（内容）+ style（版式/字体/尺寸）→ { w, h, items }
// items: {t:'rect', x, y, w, h, o?} | {t:'path', d}
(function () {
  const SPF = (window.SPF = window.SPF || {});
  const LH = 1.22; // 行高倍数

  SPF.layout = function (doc, style) {
    const T = SPF.getTemplate(style.template);
    const k = style.scale || 1;                 // 字号缩放
    const lg = style.lineGap || 1;              // 行距缩放（只影响成分行上下留白）
    const W = style.width || T.width;
    const fr = SPF.getFont(style.bodyFont, 400);
    const fb = SPF.getFont(style.bodyFont, 700);
    const ft = SPF.getFont(style.titleFont, 'max');
    const items = [];
    const bw = style.border ? style.borderW || T.borderW : 0;
    const pad = T.pad * k + bw;
    const cx = pad;
    const cw = W - pad * 2;
    let y = pad;

    function rect(x, yy, w, h, o) {
      if (w <= 0 || h <= 0) return;
      const it = { t: 'rect', x, y: yy, w, h };
      if (o != null && o < 1) it.o = o;
      items.push(it);
    }
    // 在高 size*LH 的行框里画一段字，top 是行框上沿
    function baseline(font, size, top) {
      return top + (size * LH + SPF.capHeight(font) * size) / 2;
    }
    function text(font, str, x, top, size, ls, align) {
      if (!str) return 0;
      const w = SPF.measure(font, str, size, ls);
      const sx = align === 'right' ? x - w : x;
      items.push({ t: 'path', d: SPF.textPath(font, str, sx, baseline(font, size, top), size, ls) });
      return w;
    }

    // 富文本自动换行。runs: [{text, font, br}]；br=true 表示这一段前强制换行
    function wrap(runs, maxW, size, ls) {
      const lines = [];
      let cur = { segs: [], w: 0 };
      runs.forEach((run) => {
        if (run.br && cur.segs.length) {
          lines.push(cur);
          cur = { segs: [], w: 0 };
        }
        const sp = SPF.measure(run.font, ' ', size, 0) + (ls || 0) * size;
        String(run.text || '').split(/\s+/).filter(Boolean).forEach((word) => {
          const ww = SPF.measure(run.font, word, size, ls);
          const gap = cur.segs.length ? sp : 0;
          if (cur.segs.length && cur.w + gap + ww > maxW) {
            lines.push(cur);
            cur = { segs: [], w: 0 };
            cur.segs.push({ font: run.font, text: word, x: 0 });
            cur.w = ww;
          } else {
            cur.segs.push({ font: run.font, text: word, x: cur.w + gap });
            cur.w += gap + ww;
          }
        });
      });
      if (cur.segs.length) lines.push(cur);
      return lines;
    }
    function drawLines(lines, x, top, size, ls) {
      lines.forEach((ln, i) => {
        ln.segs.forEach((s) => {
          items.push({ t: 'path', d: SPF.textPath(s.font, s.text, x + s.x, baseline(s.font, size, top + i * size * LH), size, ls) });
        });
      });
      return lines.length * size * LH;
    }
    function paragraph(runs, x, top, w, size, ls) {
      return drawLines(wrap(runs, w, size, ls), x, top, size, ls);
    }

    // ---------- 标题 ----------
    const title = String(doc.title || '').trim();
    if (title) {
      let ts = T.titleFit ? cw / SPF.measure(ft, title, 1, T.titleLs) : T.titleSize * k;
      const cap = SPF.capHeight(ft) * ts;
      items.push({ t: 'path', d: SPF.textPath(ft, title, cx, y + cap, ts, T.titleLs) });
      y += cap + ts * 0.25 + T.titleGap * k; // 0.25em 留给 p 之类的下伸部
      if (T.titleRule) {
        rect(cx, y, cw, T.hair * k);
        y += T.hair * k + 2 * k;
      }
    }

    // ---------- Serving ----------
    const ss = T.serv * k;
    T.servOrder.forEach((key) => {
      const val = String(key === 'size' ? doc.servingSize || '' : doc.servings || '').trim();
      if (!val) return;
      y += paragraph([{ text: T.servLabels[key] + val, font: fr }], cx, y, cw, ss, T.ls);
    });
    y += T.servGap * k;
    rect(cx, y, cw, T.thick * k);
    y += T.thick * k;

    // ---------- 成分表 ----------
    const rows = (doc.rows || [])
      .filter((r) => String(r.name || '').trim() || String(r.amount || '').trim())
      .map((r) => Object.assign({}, r, { _dv: SPF.displayDV(r), _amt: SPF.displayAmount(r) }));
    const bs = T.body * k;
    const hs = T.head * k;
    const hf = T.headBold ? fb : fr;
    const formNewLine = style.formNewLine != null ? style.formNewLine : T.formNewLine;

    function drawTable(list, x, w, top) {
      let yy = top;
      const gap = T.gapCols * k;
      const maxW = (font, arr, size) => arr.reduce((m, s) => Math.max(m, SPF.measure(font, s, size, T.ls)), 0);
      const dvW = Math.max(maxW(fr, list.map((r) => r._dv), bs), maxW(hf, T.headDv, hs));
      const amtW = Math.max(maxW(fr, list.map((r) => r._amt), bs), 0);
      const dvRight = x + w;
      const amtRight = dvRight - dvW - gap;

      // 表头（两列各自底对齐）
      const hl = hs * 1.12;
      const nLines = Math.max(T.headAmt.length, T.headDv.length);
      yy += T.headPadT * k;
      [[T.headAmt, amtRight], [T.headDv, dvRight]].forEach(([lines, right]) => {
        const off = nLines - lines.length;
        lines.forEach((s, i) => text(hf, s, right, yy + (off + i) * hl - (hs * LH - hl) / 2, hs, T.ls, 'right'));
      });
      yy += nLines * hl + T.headPadB * k;
      rect(x, yy, w, T.mid * k);
      yy += T.mid * k;

      const rp = T.rowPad * k * lg;
      list.forEach((r, i) => {
        const ind = (r.indent || 0) * T.indentW * k;
        const nameW = Math.max(40, w - dvW - amtW - gap * 2 - ind);
        const runs = [{ text: r.name, font: r.bold ? fb : fr }];
        let form = String(r.form || '').trim();
        if (form) {
          if (form[0] !== '(') form = '(' + form + ')';
          runs.push({ text: form, font: fr, br: formNewLine });
        }
        const lines = wrap(runs, nameW, bs, T.ls);
        yy += rp;
        const n = Math.max(1, lines.length);
        const vOff = T.valueAlign === 'middle' ? ((n - 1) * bs * LH) / 2 : T.valueAlign === 'last' ? (n - 1) * bs * LH : 0;
        drawLines(lines, x + ind, yy, bs, T.ls);
        text(fr, r._amt, amtRight, yy + vOff, bs, T.ls, 'right');
        text(fr, r._dv, dvRight, yy + vOff, bs, T.ls, 'right');
        yy += n * bs * LH + rp;
        if (i < list.length - 1) {
          if (r.rule === 'thick') {
            rect(x, yy, w, T.mid * k);
            yy += T.mid * k;
          } else if (r.rule !== 'none') {
            rect(x, yy, w, T.hair * k, T.hairO);
            yy += T.hair * k;
          }
        }
      });
      return yy;
    }

    const nCols = Math.max(1, Math.min(T.columns, rows.length || 1));
    const colGap = T.colGap * k;
    const colW = (cw - colGap * (nCols - 1)) / nCols;
    const per = Math.ceil(rows.length / nCols);
    let yEnd = y;
    for (let c = 0; c < nCols; c++) {
      yEnd = Math.max(yEnd, drawTable(rows.slice(c * per, (c + 1) * per), cx + c * (colW + colGap), colW, y));
    }
    y = yEnd;
    if (T.bottomBar) {
      rect(cx, y, cw, T.thick * k);
      y += T.thick * k;
    }

    // ---------- 脚注 / Other Ingredients ----------
    const foots = [];
    if (rows.some((r) => r._dv.indexOf('†') >= 0) && String(doc.footDagger || '').trim()) foots.push('† ' + doc.footDagger.trim());
    if (rows.some((r) => r._dv.indexOf('*') >= 0) && String(doc.footStar || '').trim()) foots.push('* ' + doc.footStar.trim());

    function drawFoots(x, w, size) {
      foots.forEach((f) => {
        y += paragraph([{ text: f, font: fr }], x, y, w, size, T.ls);
      });
    }
    function drawOther(x, w, size) {
      const other = String(doc.other || '').trim();
      if (other) {
        y += paragraph([{ text: doc.otherLabel || 'Other Ingredients:', font: fb }, { text: other, font: fr }], x, y, w, size, T.ls);
      }
      const al = String(doc.allergen || '').trim();
      if (al) {
        y += size * 0.3;
        y += paragraph([{ text: al, font: fr }], x, y, w, size, T.ls);
      }
    }
    const hasOther = String(doc.other || '').trim() || String(doc.allergen || '').trim();
    const otherInside = doc.otherPos === 'inside' && hasOther;
    const otherOutside = doc.otherPos === 'outside' && hasOther;

    if (T.footInside && foots.length) {
      y += 3 * k;
      drawFoots(cx, cw, T.foot * k);
    }
    if (otherInside) {
      y += 4 * k;
      drawOther(cx, cw, T.foot * k);
    }
    y += pad;

    // ---------- 外框 ----------
    if (bw > 0) {
      const boxH = y;
      rect(0, 0, W, bw);
      rect(0, boxH - bw, W, bw);
      rect(0, bw, bw, boxH - bw * 2);
      rect(W - bw, bw, bw, boxH - bw * 2);
    }

    // ---------- 框外 ----------
    const outsideFoots = !T.footInside && foots.length;
    if (outsideFoots || otherOutside) {
      y += T.outGap * k;
      if (outsideFoots) {
        drawFoots(0, W, T.foot * k);
        if (otherOutside) y += T.out * k * 0.35;
      }
      if (otherOutside) drawOther(0, W, T.out * k);
      y += 2 * k;
    }

    return { w: W, h: Math.ceil(y), items };
  };
})();
