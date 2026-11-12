// 绘制清单 → SVG 字符串（只有 rect 和 path，没有 <text>，不依赖任何字体）
(function () {
  const SPF = (window.SPF = window.SPF || {});
  const f = (n) => +n.toFixed(2);

  // pxScale：输出的 width/height 相对基础尺寸的倍数（PNG 倍率用）
  SPF.toSVG = function (lay, color, pxScale) {
    const s = pxScale || 1;
    let body = '';
    let textD = '';
    lay.items.forEach((it) => {
      if (it.t === 'rect') {
        body += '<rect x="' + f(it.x) + '" y="' + f(it.y) + '" width="' + f(it.w) + '" height="' + f(it.h) + '"' +
          (it.o != null ? ' fill-opacity="' + it.o + '"' : '') + '/>';
      } else if (it.t === 'path' && it.d) {
        textD += it.d;
      }
    });
    if (textD) body += '<path d="' + textD + '"/>';
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" width="' + f(lay.w * s) + '" height="' + f(lay.h * s) +
      '" viewBox="0 0 ' + f(lay.w) + ' ' + f(lay.h) + '"><g fill="' + color + '">' + body + '</g></svg>'
    );
  };
})();
