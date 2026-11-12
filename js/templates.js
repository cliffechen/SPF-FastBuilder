// 版式参数。所有尺寸是“基础单位”（≈ 1x 导出时的像素），会再乘以界面上的字号缩放。
// 新增版式：复制一份，改 id / name 和数值即可。
(function () {
  const SPF = (window.SPF = window.SPF || {});

  const base = {
    width: 480,          // 默认面板宽度
    columns: 1,          // 成分表栏数
    colGap: 28,          // 多栏时栏间距
    pad: 8,              // 外框到内容的内边距
    border: true,        // 默认是否有外框
    borderW: 2,          // 外框粗细
    titleFit: true,      // 标题是否自动撑满内容宽度
    titleSize: 40,       // titleFit=false 时的标题字号
    titleLs: 0,          // 标题字间距 (em)
    titleGap: 2,         // 标题下方留白
    titleRule: true,     // 标题下是否有细线
    serv: 13,            // Serving 两行字号
    servOrder: ['size', 'servings'],
    servLabels: { size: 'Serving Size ', servings: 'Servings Per Container ' },
    servGap: 4,          // Serving 行到粗条的间距
    thick: 9,            // 粗条
    mid: 4,              // 表头下的中粗条
    hair: 1,             // 行间细线
    hairO: 1,            // 细线不透明度
    head: 11,            // 表头字号
    headBold: true,
    headAmt: ['Amount Per Serving'],
    headDv: ['% Daily Value'],
    headPadT: 3,
    headPadB: 3,
    body: 13,            // 成分行字号
    ls: 0,               // 正文字间距 (em)
    rowPad: 3.5,         // 成分行上下内边距
    gapCols: 16,         // 名称 / 含量 / %DV 三列之间的最小间距
    indentW: 14,         // 每级缩进
    formNewLine: false,  // 来源形式是否另起一行
    valueAlign: 'first', // 含量与 %DV 对齐到：first 第一行 | middle 垂直居中 | last 最后一行
    bottomBar: true,     // 成分表末尾粗条
    foot: 10.5,          // 脚注字号
    footInside: true,    // 脚注在框内
    out: 12,             // 框外文字（Other Ingredients 等）字号
    outGap: 10,          // 框与框外文字的间距
    titleFont: 'arimo',
    bodyFont: 'arimo',
  };

  function make(over) {
    return Object.assign({}, base, over);
  }

  SPF.TEMPLATES = [
    make({ id: 'fda', name: 'FDA 经典' }),
    make({
      id: 'canva', name: 'Canva 现用风格',
      width: 520, pad: 13, borderW: 1.5,
      titleGap: 34, titleRule: false,
      serv: 15.5, servOrder: ['servings', 'size'],
      servLabels: { size: 'Serving size: ', servings: 'Servings Per Container: ' },
      servGap: 10, thick: 13, mid: 8, hair: 1, hairO: 0.5,
      head: 18, headBold: false, headAmt: ['Amount', 'per serving'], headDv: ['%Daily', 'Value'],
      headPadT: 12, headPadB: 9,
      body: 14.5, ls: 0.07, rowPad: 8, gapCols: 20,
      formNewLine: true, valueAlign: 'middle',
      foot: 17, footInside: false, out: 16, outGap: 18,
      titleFont: 'inter', bodyFont: 'inter',
    }),
    make({
      id: 'narrow', name: '瓶贴窄版',
      width: 300, pad: 6, borderW: 1.5,
      serv: 10.5, servGap: 3, thick: 6, mid: 3, hair: 0.75,
      head: 8.5, headAmt: ['Amount Per', 'Serving'], headDv: ['% Daily', 'Value'], headPadT: 2, headPadB: 2,
      body: 10.5, rowPad: 2.5, gapCols: 10, indentW: 9,
      foot: 8.5, out: 9.5, outGap: 6,
      titleFont: 'archivo-narrow', bodyFont: 'archivo-narrow',
    }),
    make({
      id: 'wide', name: '双栏宽版',
      width: 860, columns: 2, pad: 12,
      titleFit: false, titleSize: 46, titleGap: 4,
      serv: 14, body: 13.5, rowPad: 4, foot: 11, out: 12.5,
      titleFont: 'archivo', bodyFont: 'archivo',
    }),
    make({
      id: 'minimal', name: '极简无框',
      width: 480, pad: 0, border: false, borderW: 1,
      titleFit: false, titleSize: 34, titleGap: 6, titleRule: false,
      serv: 13, servGap: 8, thick: 2, mid: 1, hair: 0.75, hairO: 0.45,
      head: 11, headPadT: 6, headPadB: 6,
      body: 13.5, rowPad: 6.5,
      foot: 11, footInside: false, out: 12, outGap: 10,
      titleFont: 'inter', bodyFont: 'inter',
    }),
  ];

  SPF.getTemplate = function (id) {
    return SPF.TEMPLATES.find((t) => t.id === id) || SPF.TEMPLATES[0];
  };
})();
