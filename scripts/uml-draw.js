// Browser-side drawing code for the report diagrams (loaded by scripts/render-diagrams.mjs into Chromium).
// Every diagram is plain SVG: boxes and pills sized from the measured text (canvas measureText, Times New Roman),
// straight orthogonal connectors, no Mermaid. window.UML.<name>() returns { svg, w, h }.
(() => {
  const FONT = '"Times New Roman", Times, serif';
  const C = { teal: '#1F8A91', tealLight: '#E8F3F3', dark: '#3a3a3a', root: '#151312', ink: '#1a1a1a', grey: '#6b6b6b', line: '#4a4a4a', life: '#9a9a9a', band: '#f6f6f6', bandLine: '#d0d0d0' };
  const ctx = document.createElement('canvas').getContext('2d');
  const tw = (t, size = 14, weight = 400, style = 'normal') => { ctx.font = `${style} ${weight} ${size}px ${FONT}`; return ctx.measureText(t).width; };
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  // A small SVG builder that also remembers geometry for the overlap check.
  function Canvas() {
    const parts = [];
    const geo = { texts: [], segs: [], boxes: [] };
    return {
      parts, geo,
      text(x, y, s, { size = 14, weight = 400, fill = C.ink, anchor = 'start', style = 'normal', owner = null, mono = false } = {}) {
        const w = mono ? s.length * size * 0.6 : tw(s, size, weight, style);
        const x0 = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
        geo.texts.push({ x0, y0: y - size * 0.78, x1: x0 + w, y1: y + size * 0.22, s, owner });
        parts.push(`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${size}" font-weight="${weight}" font-style="${style}" fill="${fill}" text-anchor="${anchor}"${mono ? ' font-family="Menlo, Consolas, monospace"' : ''}>${esc(s)}</text>`);
        return w;
      },
      rect(x, y, w, h, { fill = '#fff', stroke = C.teal, sw = 1.2, rx = 0, dash = '', id = null } = {}) {
        geo.boxes.push({ x0: x, y0: y, x1: x + w, y1: y + h, id });
        parts.push(`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`);
      },
      // Orthogonal polyline; `kind` adds an arrow head / diamond at the end or start.
      path(pts, { stroke = C.line, sw = 1.3, dash = '', end = 'arrow', start = '', track = true } = {}) {
        const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
        parts.push(`<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${sw}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`);
        if (track) for (let i = 1; i < pts.length; i++) geo.segs.push([pts[i - 1], pts[i]]);
        const head = (a, b, type) => {
          const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
          const r = (dx, dy) => [b[0] + dx * Math.cos(ang) - dy * Math.sin(ang), b[1] + dx * Math.sin(ang) + dy * Math.cos(ang)];
          if (type === 'arrow') parts.push(`<path d="M${r(-9, -4.5).join(' ')} L${b.join(' ')} L${r(-9, 4.5).join(' ')} Z" fill="${stroke}"/>`);
          if (type === 'open') parts.push(`<path d="M${r(-9, -4.5).join(' ')} L${b.join(' ')} L${r(-9, 4.5).join(' ')}" fill="none" stroke="${stroke}" stroke-width="${sw}"/>`);
          if (type === 'diamond') parts.push(`<path d="M${b.join(' ')} L${r(-7, -4.5).join(' ')} L${r(-14, 0).join(' ')} L${r(-7, 4.5).join(' ')} Z" fill="${stroke}"/>`);
        };
        if (end) head(pts.at(-2), pts.at(-1), end);
        if (start) head(pts[1], pts[0], start);
      },
      raw(s) { parts.push(s); },
      svg(w, h, title) {
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.ceil(w)} ${Math.ceil(h)}" width="${Math.ceil(w)}" height="${Math.ceil(h)}" font-family='${FONT}' role="img" aria-label="${esc(title)}"><title>${esc(title)}</title><rect width="100%" height="100%" fill="#fff"/>${parts.join('')}</svg>`;
      }
    };
  }

  // ---------- sitemap: pills with number badges, hanging tree ----------
  function sitemap() {
    const cv = Canvas();
    const H1 = 38, H2 = 32, STEP = 44;
    const pill = (x, y, h, num, label, fill, { size = 15 } = {}) => {
      const pad = num ? h + 2 : 18;
      const w = pad + tw(label, size, 700) + 18;
      cv.rect(x, y, w, h, { fill, stroke: fill, rx: h / 2 });
      if (num) {
        const r = h / 2 - 3.5;
        cv.raw(`<circle cx="${x + h / 2}" cy="${y + h / 2}" r="${r}" fill="#fff"/>`);
        const fs = num.length > 4 ? 9.5 : num.length > 2 ? 10.5 : 12;
        cv.text(x + h / 2, y + h / 2 + fs * 0.36, num, { size: fs, weight: 700, fill: C.ink, anchor: 'middle', owner: 'pill' });
      }
      cv.text(x + pad, y + h / 2 + size * 0.34, label, { size, weight: 700, fill: '#fff', owner: 'pill' });
      return { x, y, w, h, cx: x + w / 2 };
    };
    const cols = [
      ['Hero', 'Teaching', 'Projects', 'About', 'Education'],
      ['Subjects', 'What I Use', 'Beyond', 'Milestones', 'Contact'],
      ['Privacy page', 'Not found (404) page']
    ];
    const colX = [30, 290, 550];
    const busY = 168, firstY = 190;
    const spineX = colX.map((x) => x + 16);
    const mid = (spineX[0] + spineX.at(-1)) / 2;
    // root and level 1, centred over the bus
    const rootLabel = 'yernazar.freedev.app /';
    const rw = 18 + tw(rootLabel, 15, 700) + 18;
    const root = pill(mid - rw / 2, 18, H1, '', rootLabel, C.root);
    const homeLabel = 'Home (EN / RU / KZ)';
    const hw = H1 + 2 + tw(homeLabel, 15, 700) + 18;
    const home = pill(mid - hw / 2, 92, H1, '01', homeLabel, C.dark);
    cv.path([[mid, root.y + H1], [mid, home.y]], { end: '', stroke: C.dark, sw: 2 });
    cv.text(root.x + root.w + 14, root.y + H1 / 2 + 5, 'redirects to /en/', { size: 13, fill: C.grey, style: 'italic' });
    cv.path([[mid, home.y + H1], [mid, busY]], { end: '', stroke: C.dark, sw: 2 });
    cv.path([[spineX[0], busY], [spineX.at(-1), busY]], { end: '', stroke: C.dark, sw: 2 });
    let n = 0, maxY = 0;
    cols.forEach((col, c) => {
      const lastY = firstY + (col.length - 1) * STEP + H2 / 2;
      cv.path([[spineX[c], busY], [spineX[c], lastY]], { end: '', stroke: C.dark, sw: 2 });
      col.forEach((label, i) => {
        n += 1;
        const y = firstY + i * STEP;
        cv.path([[spineX[c], y + H2 / 2], [colX[c] + 34, y + H2 / 2]], { end: '', stroke: C.dark, sw: 2 });
        pill(colX[c] + 34, y, H2, `01.${n}`, label, C.teal, { size: 14 });
        maxY = Math.max(maxY, y + H2);
      });
    });
    // captions under the columns
    cv.text(colX[0] + 34, maxY + 30, 'One-page home: sections 01.1-01.10 in scroll order (#top ... #contact)', { size: 13, fill: C.grey, style: 'italic' });
    cv.text(colX[0] + 34, maxY + 50, 'Same structure in /ru/ and /kk/. Any unknown URL gets /404.html (ErrorDocument 404).', { size: 13, fill: C.grey, style: 'italic' });
    const W = Math.max(...cv.geo.texts.map((x) => x.x1), ...cv.geo.boxes.map((x) => x.x1)) + 24;
    return { svg: cv.svg(W, maxY + 66, 'Sitemap of yernazar.freedev.app'), geo: cv.geo, w: W, h: maxY + 66 };
  }

  // ---------- sequence diagrams ----------
  function sequence({ title, participants, steps }) {
    const cv = Canvas();
    const SIZE = 14, ROW = 40, TOP = 16, HEAD_H = 44, GAP_MIN = 60, LEFT = 40;
    const P = participants.map((p) => ({ ...p, w: Math.max(96, tw(p.label, SIZE, 700) + 26) }));
    const idx = Object.fromEntries(P.map((p, i) => [p.id, i]));
    // flatten steps to compute the space each label needs in the gap next to its source lifeline
    const flat = [];
    const walk = (list) => list.forEach((s) => { if (s.alt) s.alt.forEach((b) => walk(b.steps)); else flat.push(s); });
    walk(steps);
    const gaps = P.slice(1).map((p, i) => Math.max(GAP_MIN, (P[i].w + p.w) / 2 + 24));
    let selfRight = 0;
    flat.forEach((s) => {
      const a = idx[s.from], b = idx[s.to];
      const need = 22 + tw(s.label, SIZE) + 14; // badge + label + margin
      if (a === b) { if (a === P.length - 1) selfRight = Math.max(selfRight, 40 + tw(s.label, SIZE) + 20); else gaps[a] = Math.max(gaps[a], 40 + tw(s.label, SIZE) + 24); }
      else if (b > a) gaps[a] = Math.max(gaps[a], need);
      else gaps[a - 1] = Math.max(gaps[a - 1], need);
    });
    const xs = [LEFT + P[0].w / 2];
    gaps.forEach((g) => xs.push(xs.at(-1) + g));
    const W = Math.max(xs.at(-1) + P.at(-1).w / 2 + 30 + selfRight, ...flat.map(() => 0));
    // guards must fit on one line inside the frame
    const frameX0 = 12, frameX1 = W - 12;
    // vertical layout pass
    let y = TOP + HEAD_H + 26;
    const draw = [];
    let num = 0;
    const place = (list) => list.forEach((s) => {
      if (s.alt) {
        const top = y; draw.push({ kind: 'frameTop', y: top, guard: s.alt[0].cond });
        y += 30;
        s.alt.forEach((br, bi) => {
          if (bi) { draw.push({ kind: 'else', y, guard: br.cond }); y += 30; }
          place(br.steps);
        });
        y += 4; draw.push({ kind: 'frameEnd', top, y }); y += 22;
      } else {
        num += 1;
        const self = s.from === s.to;
        draw.push({ kind: 'msg', s, y: y + 18, num });
        y += self ? ROW + 14 : ROW;
      }
    });
    place(steps);
    const H = y + 12;
    // lifelines first (under everything)
    P.forEach((p, i) => cv.path([[xs[i], TOP + HEAD_H], [xs[i], H - 8]], { stroke: C.life, sw: 1, dash: '4 4', end: '', track: false }));
    // frames
    draw.filter((d) => d.kind === 'frameEnd').forEach((d) => cv.rect(frameX0, d.top, frameX1 - frameX0, d.y - d.top, { fill: 'none', stroke: C.teal, sw: 1, dash: '5 3' }));
    const guard = (gy, text, withTab) => {
      let x = frameX0 + 8;
      if (withTab) {
        cv.raw(`<path d="M${frameX0} ${gy} h40 v14 l-6 6 h-34 Z" fill="${C.tealLight}" stroke="${C.teal}" stroke-width="1"/>`);
        cv.text(frameX0 + 8, gy + 15, 'alt', { size: 13, weight: 700, fill: C.teal, owner: 'tab' });
        x = frameX0 + 50;
      }
      const w = tw(text, 13, 400, 'italic');
      // The guard sits on one line between two lifelines (first gap wide enough), so it never crosses one.
      const fit = xs.findIndex((lx, i) => i < xs.length - 1 && xs[i + 1] - lx - 20 >= w && lx + 10 > x - 10);
      if (fit >= 0) x = xs[fit] + 10;
      else cv.raw(`<rect x="${x - 4}" y="${gy + 3}" width="${w + 8}" height="17" fill="#fff"/>`);
      cv.text(x, gy + 15, text, { size: 13, fill: C.teal, style: 'italic', owner: 'guard' });
    };
    draw.forEach((d) => {
      if (d.kind === 'frameTop') guard(d.y, d.guard, true);
      if (d.kind === 'else') { cv.path([[frameX0, d.y], [frameX1, d.y]], { stroke: C.teal, sw: 1, dash: '5 3', end: '', track: false }); guard(d.y, d.guard, false); }
    });
    // heads
    P.forEach((p, i) => {
      if (p.actor) {
        const cx = xs[i];
        cv.raw(`<g stroke="${C.dark}" stroke-width="1.4" fill="none"><circle cx="${cx}" cy="${TOP + 5}" r="5"/><path d="M${cx} ${TOP + 10} v10 M${cx - 8} ${TOP + 13} h16 M${cx} ${TOP + 20} l-7 8 M${cx} ${TOP + 20} l7 8"/></g>`);
        cv.text(cx, TOP + HEAD_H - 1, p.label, { size: SIZE, weight: 700, anchor: 'middle', owner: 'head' });
      } else {
        cv.rect(xs[i] - p.w / 2, TOP, p.w, HEAD_H - 6, { fill: C.tealLight, stroke: C.teal, rx: 3 });
        cv.text(xs[i], TOP + (HEAD_H - 6) / 2 + 5, p.label, { size: SIZE, weight: 700, anchor: 'middle', owner: 'head' });
      }
    });
    // messages
    draw.filter((d) => d.kind === 'msg').forEach(({ s, y: my, num: n }) => {
      const a = idx[s.from], b = idx[s.to];
      const xa = xs[a], xb = xs[b];
      const dash = s.reply ? '5 3' : '';
      const badge = (x, yy) => {
        cv.raw(`<circle cx="${x}" cy="${yy}" r="8.5" fill="${C.teal}"/>`);
        cv.text(x, yy + 4, String(n), { size: 11, weight: 700, fill: '#fff', anchor: 'middle', owner: 'badge' });
      };
      if (a === b) {
        cv.path([[xa + 9, my], [xa + 30, my], [xa + 30, my + 16], [xa + 3, my + 16]], { dash, end: 'arrow' });
        badge(xa, my);
        cv.text(xa + 40, my + 12, s.label, { size: SIZE });
      } else {
        const dir = Math.sign(xb - xa);
        cv.path([[xa + dir * 9, my], [xb - dir * 2, my]], { dash, end: s.reply ? 'open' : 'arrow' });
        badge(xa, my);
        // label sits above the arrow, inside the gap next to the source lifeline
        const lx = dir > 0 ? xa + 14 : xa - 14;
        cv.text(lx, my - 7, s.label, { size: SIZE, anchor: dir > 0 ? 'start' : 'end' });
      }
    });
    return { svg: cv.svg(W, H, title), geo: cv.geo, w: W, h: H, xs };
  }

  const seqLanguage = () => sequence({
    title: 'Sequence diagram: switching the language',
    participants: [
      { id: 'V', label: 'Visitor', actor: true },
      { id: 'LS', label: 'LangSwitch (Dock)' },
      { id: 'B', label: 'Browser' },
      { id: 'H', label: 'InfinityFree host' }
    ],
    steps: [
      { from: 'V', to: 'LS', label: 'click "KZ" on /en/#projects' },
      { alt: [
        { cond: '[JavaScript on and the hash is a home section]', steps: [{ from: 'LS', to: 'LS', label: 'href = /kk/#projects' }] },
        { cond: '[no JavaScript, or the Privacy or 404 page]', steps: [{ from: 'LS', to: 'LS', label: 'keep the pre-built href' }] }
      ] },
      { from: 'LS', to: 'B', label: 'follow the link' },
      { from: 'B', to: 'H', label: 'GET /kk/ (HTTPS)' },
      { from: 'H', to: 'B', label: '200 kk/index.html', reply: true },
      { from: 'B', to: 'V', label: 'same section in Kazakh', reply: true }
    ]
  });

  const seqContact = () => sequence({
    title: 'Sequence diagram: contact flow with the protected e-mail address',
    participants: [
      { id: 'V', label: 'Visitor', actor: true },
      { id: 'C', label: 'Contact section' },
      { id: 'JS', label: 'contact.ts' },
      { id: 'M', label: 'Mail app or clipboard' }
    ],
    steps: [
      { alt: [
        { cond: '[JavaScript off]', steps: [{ from: 'C', to: 'V', label: 'address as text with " [at] "', reply: true }] },
        { cond: '[JavaScript on]', steps: [
          { from: 'JS', to: 'C', label: 'join user + "@" + domain' },
          { from: 'V', to: 'C', label: 'hover, focus or tap' },
          { from: 'JS', to: 'C', label: 'set the mailto: link' },
          { from: 'V', to: 'C', label: 'click the e-mail row' },
          { from: 'C', to: 'M', label: 'open the mail app' },
          { from: 'V', to: 'C', label: 'or click "Copy"' },
          { from: 'JS', to: 'M', label: 'write to clipboard' },
          { from: 'JS', to: 'V', label: '"Copied" (aria-live)', reply: true }
        ] }
      ] }
    ]
  });

  // ---------- box diagrams (components, deployment) ----------
  function boxes(cv, defs) {
    const B = {};
    for (const d of defs) {
      const titleW = tw(d.title, 14, 700);
      const lineW = Math.max(0, ...(d.lines ?? []).map((l) => tw(l, 13)));
      const w = d.w ?? Math.max(titleW, lineW) + 24;
      const h = 30 + (d.lines?.length ? d.lines.length * 17 + 8 : 0);
      const x = d.x, y = d.y;
      cv.rect(x, y, w, h, { fill: d.fill ?? C.tealLight, stroke: d.stroke ?? C.teal, rx: 3, id: d.id });
      cv.text(x + w / 2, y + 20, d.title, { size: 14, weight: 700, anchor: 'middle', owner: d.id });
      if (d.lines?.length) {
        cv.path([[x, y + 30], [x + w, y + 30]], { stroke: d.stroke ?? C.teal, sw: 0.8, end: '', track: false });
        d.lines.forEach((l, i) => cv.text(x + 10, y + 30 + 16 + i * 17, l, { size: 13, owner: d.id }));
      }
      B[d.id] = { x, y, w, h, cx: x + w / 2, cy: y + h / 2, r: x + w, b: y + h };
    }
    return B;
  }
  // A layer band; the label goes where no connector passes (lx = left x of the label, top or bottom row).
  function band(cv, y, h, label, W, { lx = 18, bottom = false } = {}) {
    cv.rect(8, y, W - 16, h, { fill: C.band, stroke: C.bandLine, sw: 0.8, rx: 4 });
    cv.text(lx, bottom ? y + h - 7 : y + 15, label.toUpperCase(), { size: 11, weight: 700, fill: C.grey });
  }
  const label = (cv, x, y, s, o = {}) => cv.text(x, y, s, { size: 12.5, fill: C.grey, style: 'italic', ...o });

  function componentsStructure() {
    const cv = Canvas();
    const W = 860;
    band(cv, 10, 92, 'Pages (src/pages)', W);
    band(cv, 122, 100, 'Layout (src/layouts)', W, { bottom: true });
    band(cv, 242, 150, 'Sections and components', W, { lx: 440, bottom: true });
    const B = boxes(cv, [
      { id: 'root', x: 22, y: 36, title: 'index.astro', lines: ['redirect to /en/'] },
      { id: 'home', x: 150, y: 36, title: '[lang]/index.astro', lines: ['getStaticPaths: en, ru, kk'] },
      { id: 'priv', x: 380, y: 36, title: '[lang]/privacy.astro' },
      { id: 'l404', x: 560, y: 36, title: '[lang]/404.astro' },
      { id: 'r404', x: 718, y: 36, title: '404.astro' },
      { id: 'base', x: 240, y: 148, w: 420, title: 'layouts/Base.astro', lines: ['html lang, meta, hreflang, canonical, skip link'] },
      { id: 'card', x: 22, y: 288, title: 'ProfileCard' },
      { id: 'sec', x: 132, y: 288, title: 'Section components', lines: ['Hero, Teaching, Projects, About,', 'Education, Subjects, Skills,', 'Beyond, Milestones, Contact'] },
      { id: 'dock', x: 384, y: 288, title: 'Dock' },
      { id: 'ls', x: 476, y: 288, title: 'LangSwitch' },
      { id: 'foot', x: 600, y: 288, title: 'Footer' },
      { id: 'shared', x: 700, y: 288, title: 'Shared parts', lines: ['Row, SectionHeading,', 'Icon, NotFound'] }
    ]);
    const sw = { stroke: C.line };
    // pages wrap their content in Base
    [[B.home, B.home.r - 22], [B.priv, B.priv.cx], [B.l404, 640]].forEach(([p, x]) => cv.path([[x, p.b], [x, B.base.y]], { ...sw, end: 'arrow' }));
    label(cv, B.home.r - 14, 136, 'wraps');
    // the home page composes the profile card and the sections (left of Base)
    cv.path([[B.home.x + 40, B.home.b], [B.home.x + 40, 262]], { ...sw, end: '', start: 'diamond' });
    cv.path([[B.home.x + 40, 262], [B.card.cx, 262], [B.card.cx, B.card.y]], { ...sw, end: 'open' });
    cv.path([[B.home.x + 40, 262], [B.home.x + 40, B.sec.y]], { ...sw, end: 'open' });
    // Base composes Dock and Footer
    cv.path([[B.dock.cx, B.base.b], [B.dock.cx, B.dock.y]], { ...sw, start: 'diamond', end: 'open' });
    cv.path([[B.foot.cx, B.base.b], [B.foot.cx, B.foot.y]], { ...sw, start: 'diamond', end: 'open' });
    cv.path([[B.dock.r, B.dock.cy], [B.ls.x, B.ls.cy]], { ...sw, start: 'diamond', end: 'open' });
    // 404 pages and the sections use the shared parts
    const dash = { stroke: C.line, dash: '5 3' };
    cv.path([[B.l404.r - 16, B.l404.b], [B.l404.r - 16, 112], [B.shared.x + 30, 112], [B.shared.x + 30, B.shared.y]], { ...dash, end: 'open' });
    cv.path([[B.r404.cx + 30, B.r404.b], [B.r404.cx + 30, B.shared.y]], { ...dash, end: 'open' });
    cv.path([[B.sec.cx, B.sec.b], [B.sec.cx, 410], [B.shared.cx + 30, 410], [B.shared.cx + 30, B.shared.b]], { ...dash, end: 'open' });
    label(cv, B.shared.x + 36, 236, 'uses');
    label(cv, B.sec.cx + 8, 426, 'uses (Row, SectionHeading, Icon)');
    // legend
    const ly = 452;
    cv.path([[24, ly], [60, ly]], { ...sw, start: 'diamond', end: 'open', track: false }); cv.text(68, ly + 4, 'composition (contains)', { size: 12.5 });
    cv.path([[240, ly], [276, ly]], { ...sw, end: 'arrow', track: false }); cv.text(284, ly + 4, 'wraps in the layout', { size: 12.5 });
    cv.path([[430, ly], [466, ly]], { ...dash, end: 'open', track: false }); cv.text(474, ly + 4, 'uses', { size: 12.5 });
    return { svg: cv.svg(W, 470, 'Component diagram, part 1: pages, layout and components'), geo: cv.geo, w: W, h: 470 };
  }

  function componentsData() {
    const cv = Canvas();
    const W = 860;
    band(cv, 30, 92, 'Layout and components', W, { lx: 110 });
    band(cv, 150, 112, 'Config and i18n', W, { lx: 110 });
    band(cv, 300, 150, 'Scripts and styles', W, { lx: 640, bottom: true });
    const B = boxes(cv, [
      { id: 'ls', x: 46, y: 56, title: 'LangSwitch' },
      { id: 'base', x: 250, y: 56, title: 'Base.astro', lines: ['head, dock, footer'] },
      { id: 'sec', x: 560, y: 56, w: 270, title: 'Section components', lines: ['all visible content'] },
      { id: 'cfg', x: 30, y: 178, title: 'i18n/config.ts', lines: ['locales en, ru, kk', 'defaultLocale en'] },
      { id: 'i18n', x: 250, y: 178, title: 'i18n/index.ts', lines: ['getDict(locale)', 'localePath(locale, page)'] },
      { id: 'dict', x: 470, y: 178, title: 'en.ts, ru.ts, kk.ts', lines: ['all text, alt, meta'] },
      { id: 'site', x: 680, y: 178, title: 'config/site.ts', lines: ['URLs, socials, e-mail parts', 'images, form key'] },
      { id: 'js', x: 46, y: 340, title: 'scripts/*.ts', lines: ['motion.ts (GSAP)', 'smooth-scroll.ts (Lenis)', 'projects-preview.ts', 'kbtu-theme.ts, contact.ts'] },
      { id: 'css', x: 300, y: 340, title: 'styles/*.css', lines: ['tokens.css, global.css,', 'fonts.css'] }
    ]);
    const dash = { stroke: C.line, dash: '5 3', end: 'open' };
    cv.path([[B.ls.cx, B.ls.b], [B.ls.cx, B.cfg.y]], dash);
    label(cv, B.ls.cx + 8, 140, 'lists locales');
    cv.path([[B.base.x + 40, B.base.b], [B.base.x + 40, B.i18n.y]], dash);
    label(cv, B.base.x + 48, 140, 'reads text');
    cv.path([[B.sec.x + 30, B.sec.b], [B.sec.x + 30, 136], [B.i18n.r - 30, 136], [B.i18n.r - 30, B.i18n.y]], dash);
    label(cv, B.i18n.r - 22, 168, 'reads text');
    cv.path([[B.site.cx, B.sec.b], [B.site.cx, B.site.y]], dash);
    label(cv, B.site.cx - 8, 140, 'links, e-mail, images', { anchor: 'end' });
    cv.path([[B.i18n.x, B.i18n.y + 50], [B.cfg.r, B.i18n.y + 50]], { stroke: C.line, end: 'arrow' });
    cv.path([[B.i18n.r, B.i18n.y + 50], [B.dict.x, B.dict.y + 50]], { stroke: C.line, end: 'arrow' });
    label(cv, B.i18n.r + 4, B.i18n.y + 44, '1..3');
    // Base bundles the scripts and imports the styles: routed round the top-left so nothing is crossed
    cv.path([[B.base.cx + 30, B.base.y], [B.base.cx + 30, 20], [18, 20], [18, 318], [B.js.cx, 318], [B.js.cx, B.js.y]], dash);
    cv.path([[B.js.cx, 318], [B.css.cx, 318], [B.css.cx, B.css.y]], dash);
    label(cv, B.js.cx + 8, 334, 'bundles');
    label(cv, B.css.cx + 8, 334, 'imports');
    const ly = 472;
    cv.path([[24, ly], [60, ly]], { ...dash, track: false }); cv.text(68, ly + 4, 'depends on (import)', { size: 12.5 });
    cv.path([[230, ly], [266, ly]], { stroke: C.line, end: 'arrow', track: false }); cv.text(274, ly + 4, 'loads (1..3 dictionaries, locale list)', { size: 12.5 });
    return { svg: cv.svg(W, 490, 'Component diagram, part 2: content, configuration, scripts and styles'), geo: cv.geo, w: W, h: 490 };
  }

  function deployment() {
    const cv = Canvas();
    const W = 900;
    const B = boxes(cv, [
      { id: 'mac', x: 20, y: 120, title: "Student's Mac", lines: ['src/ + tests/'] },
      { id: 'dist', x: 250, y: 120, title: 'dist/', lines: ['HTML, CSS, JS, fonts', '.htaccess'] },
      { id: 'host', x: 510, y: 120, title: 'InfinityFree htdocs/', lines: ['Apache + .htaccess', 'HTTPS, HSTS, CSP, 404'] },
      { id: 'vis', x: 730, y: 120, title: "Visitor's browser", lines: ['yernazar.freedev.app'] },
      { id: 'gh', x: 20, y: 290, title: 'GitHub', lines: ['Yernazar-KBTU/portfolio-tsis1', 'tag v1.0-submission'], fill: '#f4f4f4', stroke: '#8a8a8a' },
      { id: 'res', x: 20, y: 12, title: 'tests/results/', lines: ['Playwright + axe'], fill: '#f4f4f4', stroke: '#8a8a8a' }
    ]);
    const s = { stroke: C.line, end: 'arrow' };
    const yMid = 150;
    cv.path([[B.mac.r, yMid], [B.dist.x, yMid]], s); label(cv, B.mac.r + 8, yMid - 8, 'npm run build');
    cv.path([[B.dist.r, yMid], [B.host.x, yMid]], s); label(cv, B.dist.r + 8, yMid - 8, 'ZIP or FTP upload');
    cv.path([[B.host.r, yMid], [B.vis.x, yMid]], s); label(cv, B.host.r + 6, yMid - 8, 'HTTPS');
    cv.path([[B.mac.x + 40, B.mac.b], [B.mac.x + 40, B.gh.y]], s); label(cv, B.mac.x + 48, 250, 'git push + tag');
    cv.path([[B.mac.x + 40, B.mac.y], [B.mac.x + 40, B.res.b]], s); label(cv, B.mac.x + 48, 100, 'npm test');
    cv.path([[B.vis.cx, B.vis.b], [B.vis.cx, 260], [B.mac.r + 40, 260], [B.mac.r + 40, B.mac.b - 10], [B.mac.r, B.mac.b - 10]], { stroke: C.line, dash: '5 3', end: 'open' });
    label(cv, 330, 252, 'npm run test:live checks the public site');
    return { svg: cv.svg(W, 380, 'Deployment and release flow'), geo: cv.geo, w: W, h: 380 };
  }

  // ---------- overlap check: text vs text, text vs connector, text vs foreign box ----------
  function check(geo) {
    const errs = [];
    const hit = (a, b, pad = 1) => a.x0 < b.x1 - pad && a.x1 > b.x0 + pad && a.y0 < b.y1 - pad && a.y1 > b.y0 + pad;
    const segBox = ([p, q]) => ({ x0: Math.min(p[0], q[0]) - 0.6, x1: Math.max(p[0], q[0]) + 0.6, y0: Math.min(p[1], q[1]) - 0.6, y1: Math.max(p[1], q[1]) + 0.6 });
    geo.texts.forEach((t, i) => {
      geo.texts.slice(i + 1).forEach((u) => { if (hit(t, u, 0)) errs.push(`text "${t.s}" overlaps text "${u.s}"`); });
      geo.segs.forEach((s) => { if (hit(t, segBox(s), 0)) errs.push(`text "${t.s}" overlaps a line at ${s.map((p) => p.map(Math.round).join(',')).join(' -> ')}`); });
      if (!t.owner) geo.boxes.forEach((b) => { if (b.id && hit(t, b, 0)) errs.push(`text "${t.s}" overlaps box ${b.id}`); });
    });
    // connectors must not run through boxes they do not start or end at
    geo.segs.forEach((s) => geo.boxes.forEach((b) => {
      if (!b.id) return;
      const sb = segBox(s);
      const inner = { x0: b.x0 + 2, x1: b.x1 - 2, y0: b.y0 + 2, y1: b.y1 - 2 };
      if (hit(sb, inner, 0)) errs.push(`line ${s.map((p) => p.map(Math.round).join(',')).join(' -> ')} crosses box ${b.id}`);
    }));
    return errs;
  }

  window.UML = { sitemap, seqLanguage, seqContact, componentsStructure, componentsData, deployment, check };
})();
