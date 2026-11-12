// 导出：透明 PNG（倍率）、复制到剪贴板、SVG
(function () {
  const SPF = (window.SPF = window.SPF || {});

  SPF.toPNGBlob = function (lay, color, scale) {
    return new Promise((resolve, reject) => {
      const svg = SPF.toSVG(lay, color, scale);
      const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
      const img = new Image();
      img.onload = function () {
        const c = document.createElement('canvas');
        c.width = Math.round(lay.w * scale);
        c.height = Math.round(lay.h * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); // 不填底色 → 透明
        URL.revokeObjectURL(url);
        c.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG 生成失败'))), 'image/png');
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error('SVG 渲染失败'));
      };
      img.src = url;
    });
  };

  SPF.download = function (blob, filename) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  SPF.copyPNG = function (lay, color, scale) {
    if (!navigator.clipboard || !window.ClipboardItem) {
      return Promise.reject(new Error('当前浏览器不支持复制图片，请用“下载 PNG”'));
    }
    // 把 Promise 直接交给 ClipboardItem，避免异步生成图片后丢失“用户点击”授权
    return navigator.clipboard.write([new ClipboardItem({ 'image/png': SPF.toPNGBlob(lay, color, scale) })]);
  };
})();
