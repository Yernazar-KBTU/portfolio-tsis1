// One visual system for every figure of the report (loaded before scripts/uml-draw.js by scripts/render-diagrams.mjs).
// Every figure is drawn at the same design width W and the report scales it to the 170 mm text column, so the
// factor is the same for all figures (170 mm / 760 px = 0.224 mm per px, 1 px = 0.634 pt). The sizes below are
// chosen for print: 17.5 px pill labels = 11.1 pt, 14.5 px labels and badge numbers = 9.2 pt, 60 px pills = 13.4 mm,
// 3 px connectors = 2.5 px at 100 %.
(() => {
  window.DS = {
    W: 760,
    FONT: 'Arial, Helvetica, sans-serif',
    C: {
      charcoal: '#3d3d3d', // root and level-1 nodes, pages, layouts, machines
      teal: '#1f8a91', // site token --c-accent-fill (filled teal surface with white text)
      white: '#ffffff',
      group: '#eef1f1', // the one light grey for group backgrounds (layers, wireframe blocks)
      groupLine: '#cfd6d6',
      line: '#444444', // connectors and message arrows
      life: '#9a9a9a', // sequence lifelines
      ink: '#1a1a1a', // numbers in badges, dark text on white
      note: '#555555' // italic notes and connector labels
    },
    size: { pill: 17.5, small: 14.5, badge: 14.5, label: 14.5, note: 14, title: 15.5, line: 14, group: 14, head: 15.5 },
    lw: { connector: 3, message: 2.4, lifeline: 1.4, frame: 2, outline: 2.4 },
    radius: { box: 12, group: 10 },
    pillH: { l1: 60, l2: 58, l3: 46 },
    badgeDisc: 3.5 // width of the coloured ring around a free-standing step badge
  };
})();
