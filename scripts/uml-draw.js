// Browser-side drawing code for the report figures (loaded by scripts/render-diagrams.mjs into Chromium after
// scripts/diagram-style.js). Every figure is plain SVG in one visual system (window.DS): bold rounded nodes in
// charcoal or the site teal with white text, white number badges, dark orthogonal connectors, one light grey for
// groups. Text is measured with canvas measureText, boxes are sized from the text. window.UML.<name>() returns
// { svg, geo }; window.UML.check(geo) lists every overlap, every label outside its box and every figure that is
// wider than the design width.
(() => {
  const S = window.DS;
  const C = S.C;
  const W = S.W;
  const M = 14; // outer margin
  const ctx = document.createElement('canvas').getContext('2d');
  const tw = (t, size, weight = 400, style = 'normal') => { ctx.font = `${style} ${weight} ${size}px ${S.FONT}`; return ctx.measureText(t).width; };
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const f1 = (n) => (Math.round(n * 10) / 10).toString();

  // A small SVG builder that also records geometry for the check.
  function Canvas() {
    const parts = [];
    const geo = { texts: [], segs: [], boxes: [], errs: [] };
    return {
      parts, geo,
      text(x, y, s, { size = S.size.label, weight = 400, fill = C.ink, anchor = 'start', style = 'normal', owner = null, within = null } = {}) {
        const w = tw(s, size, weight, style);
        const x0 = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
        geo.texts.push({ x0, y0: y - size * 0.74, x1: x0 + w, y1: y + size * 0.22, s, owner, within });
        parts.push(`<text x="${f1(x)}" y="${f1(y)}" font-size="${size}" font-weight="${weight}"${style !== 'normal' ? ` font-style="${style}"` : ''} fill="${fill}"${anchor !== 'start' ? ` text-anchor="${anchor}"` : ''}>${esc(s)}</text>`);
        return w;
      },
      rect(x, y, w, h, { fill = C.white, stroke = 'none', sw = 0, rx = 0, dash = '', id = null } = {}) {
        if (id) geo.boxes.push({ x0: x, y0: y, x1: x + w, y1: y + h, id });
        parts.push(`<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="${rx}" fill="${fill}"${stroke !== 'none' ? ` stroke="${stroke}" stroke-width="${sw}"` : ''}${dash ? ` stroke-dasharray="${dash}"` : ''}/>`);
        return { x, y, w, h, r: x + w, b: y + h, cx: x + w / 2, cy: y + h / 2, id };
      },
      circle(cx, cy, r, fill) { parts.push(`<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r)}" fill="${fill}"/>`); },
      // Orthogonal polyline; `end` / `start` add an arrow head ('arrow', 'open') or a composition diamond.
      path(pts, { stroke = C.line, sw = S.lw.connector, dash = '', end = '', start = '', track = true } = {}) {
        const d = pts.map((p, i) => `${i ? 'L' : 'M'}${f1(p[0])} ${f1(p[1])}`).join(' ');
        parts.push(`<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${sw}"${dash ? ` stroke-dasharray="${dash}"` : ''} stroke-linejoin="round"/>`);
        if (track) for (let i = 1; i < pts.length; i++) geo.segs.push([pts[i - 1], pts[i]]);
        const head = (a, b, type) => {
          const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
          const r = (dx, dy) => [b[0] + dx * Math.cos(ang) - dy * Math.sin(ang), b[1] + dx * Math.sin(ang) + dy * Math.cos(ang)].map(f1).join(' ');
          const L = 7 + sw * 2, Hw = 3 + sw;
          if (type === 'arrow') parts.push(`<path d="M${r(-L, -Hw)} L${r(0, 0)} L${r(-L, Hw)} Z" fill="${stroke}"/>`);
          if (type === 'open') parts.push(`<path d="M${r(-L, -Hw)} L${r(0, 0)} L${r(-L, Hw)}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`);
          if (type === 'diamond') parts.push(`<path d="M${r(0, 0)} L${r(-8, -Hw)} L${r(-16, 0)} L${r(-8, Hw)} Z" fill="${C.white}" stroke="${stroke}" stroke-width="${sw * 0.8}"/>`);
        };
        if (end) head(pts.at(-2), pts.at(-1), end);
        if (start) head(pts[1], pts[0], start);
      },
      raw(s) { parts.push(s); },
      svg(h, title) {
        const right = Math.max(0, ...geo.texts.map((t) => t.x1), ...geo.boxes.map((b) => b.x1));
        if (right > W - 4) geo.errs.push(`content reaches x=${Math.round(right)}, wider than the design width ${W}`);
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${Math.ceil(h)}" width="${W}" height="${Math.ceil(h)}" font-family="${S.FONT}" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title><rect width="100%" height="100%" fill="#fff"/>${parts.join('')}</svg>`;
      }
    };
  }

  // ---------- shared elements ----------
  // White number badge with a dark bold number; `disc` adds the coloured ring for free-standing step badges.
  function badge(cv, cx, cy, r, num, { disc = null, owner = 'badge' } = {}) {
    const R = r + (disc ? S.badgeDisc : 0);
    if (disc) { cv.circle(cx, cy, R, disc); owner = `badge ${num} ${Math.round(cx)},${Math.round(cy)}`; }
    cv.geo.boxes.push({ x0: cx - R, y0: cy - R, x1: cx + R, y1: cy + R, id: disc ? owner : `${owner} badge` });
    cv.circle(cx, cy, r, C.white);
    cv.text(cx, cy + S.size.badge * 0.36, num, { size: S.size.badge, weight: 700, fill: C.ink, anchor: 'middle', owner, within: { x0: cx - r, x1: cx + r, y0: cy - r, y1: cy + r } });
  }
  // Fully rounded pill with a badge at the left end and a bold white label.
  const pillW = (h, label, size) => h + 6 + tw(label, size, 700) + h * 0.42;
  function pill(cv, x, y, h, num, label, fill, size = S.size.pill) {
    const w = pillW(h, label, size);
    const id = `pill ${num} ${label}`;
    const b = cv.rect(x, y, w, h, { fill, rx: h / 2, id });
    badge(cv, x + h / 2, y + h / 2, h / 2 - 5, num, { owner: id });
    cv.text(x + h + 6, y + h / 2 + size * 0.36, label, { size, weight: 700, fill: C.white, owner: id, within: b });
    return b;
  }
  // Rounded box with a bold white title and optional lines (components, deployment, sequence heads).
  const boxH = (lines) => (lines?.length ? 36 + lines.length * 19 + 8 : 40);
  const boxW = (title, lines) => Math.max(tw(title, S.size.title, 700), ...(lines ?? []).map((l) => tw(l, S.size.line))) + 28;
  function box(cv, x, y, { id, title, lines = [], fill = C.teal, w = null }) {
    const bw = w ?? boxW(title, lines);
    const b = cv.rect(x, y, bw, boxH(lines), { fill, rx: S.radius.box, id });
    cv.text(x + bw / 2, y + 26, title, { size: S.size.title, weight: 700, fill: C.white, anchor: 'middle', owner: id, within: b });
    if (lines.length) {
      cv.raw(`<path d="M${f1(x + 12)} ${f1(y + 36)} H${f1(x + bw - 12)}" stroke="${C.white}" stroke-opacity=".45" stroke-width="1"/>`);
      lines.forEach((l, i) => cv.text(x + 14, y + 36 + 19 + i * 19, l, { size: S.size.line, fill: C.white, owner: id, within: b }));
    }
    return b;
  }
  // A layer: light grey band with a bold caps label in one of its corners (where no connector passes).
  function band(cv, y, h, label, { lx = null, bottom = false } = {}) {
    cv.rect(6, y, W - 12, h, { fill: C.group, stroke: C.groupLine, sw: 1, rx: S.radius.group });
    const s = label.toUpperCase();
    const x = lx ?? W - 6 - 14 - tw(s, S.size.group, 700);
    cv.text(x, bottom ? y + h - 10 : y + 22, s, { size: S.size.group, weight: 700, fill: C.charcoal, owner: 'band' });
  }
  const note = (cv, x, y, s, o = {}) => cv.text(x, y, s, { size: S.size.note, fill: C.note, style: 'italic', ...o });
  // Legend row in the same style: line samples and colour swatches with short labels.
  function legend(cv, y, items) {
    let x = M + 6;
    items.forEach((it) => {
      if (it.badge) {
        badge(cv, x + 15, y - 5, 11.5, it.badge, { disc: C.teal });
        x += 38;
      } else if (it.swatch) {
        cv.rect(x, y - 13, 30, 18, { fill: it.swatch, rx: 9 });
        x += 38;
      } else {
        cv.path([[x, y - 4], [x + 40, y - 4]], { sw: it.sw ?? S.lw.message, dash: it.dash ?? '', end: it.end ?? '', start: it.start ?? '', track: false });
        x += 48;
      }
      x += cv.text(x, y, it.label, { size: S.size.note, fill: C.ink }) + 26;
    });
  }

  // ---------- sitemap ----------
  function sitemap() {
    const cv = Canvas();
    const H1 = S.pillH.l1, H2 = S.pillH.l2, H3 = S.pillH.l3;
    const lw = { sw: S.lw.connector, stroke: C.line };
    // root, centred
    const rootLabel = 'YERNAZAR.FREEDEV.APP';
    const rw = pillW(H1, rootLabel, S.size.pill);
    const root = pill(cv, W / 2 - rw / 2, 12, H1, '/', rootLabel, C.charcoal);
    note(cv, root.r + 14, root.cy + 5, 'redirects to /en/');
    // level 1 across the width
    const l1 = [['01', 'Home (EN / RU / KZ)'], ['02', 'Privacy'], ['03', 'Not found (404)']];
    const widths = l1.map(([, l]) => pillW(H1, l, S.size.pill));
    const gap = (W - 2 * M - widths.reduce((a, b) => a + b, 0)) / (l1.length - 1);
    const bus1 = root.b + 26, y1 = bus1 + 24;
    let x = M;
    const L1 = l1.map(([n, l], i) => { const p = pill(cv, x, y1, H1, n, l, C.charcoal); x += widths[i] + gap; return p; });
    const drop = L1.map((p) => p.x + 42);
    cv.path([[W / 2, root.b], [W / 2, bus1]], lw);
    cv.path([[drop[0], bus1], [drop.at(-1), bus1]], lw);
    L1.forEach((p, i) => cv.path([[drop[i], bus1], [drop[i], p.y]], lw));
    // level 3 notes: the per-language URLs of the privacy and 404 pages, stacked with elbows
    const stack = (parent, num, items) => {
      const spine = parent.x + 30;
      let yy = parent.b + 12, last = 0;
      items.forEach((label, i) => {
        const p = pill(cv, spine + 20, yy, H3, `${num}.${i + 1}`, label, C.charcoal, S.size.small);
        cv.path([[spine, p.cy], [p.x, p.cy]], lw);
        last = p.cy; yy = p.b + 7;
      });
      cv.path([[spine, parent.b], [spine, last]], lw);
      return yy;
    };
    const endP = stack(L1[1], '02', ['/en/privacy/', '/ru/privacy/', '/kk/privacy/']);
    const endN = stack(L1[2], '03', ['/404.html', '/en/404/', '/ru/404/', '/kk/404/']);
    // level 2: the ten one-page sections under Home, three columns on a second bus
    const homeDrop = L1[0].x + 34;
    note(cv, homeDrop + 16, L1[0].b + 30, 'one page per language:');
    note(cv, homeDrop + 16, L1[0].b + 50, '/en/, /ru/, /kk/');
    const bus2 = Math.max(endP, endN) + 14;
    const cols = [['Hero', 'Teaching', 'Projects', 'About'], ['Education', 'Subjects', 'What I Use'], ['Beyond', 'Milestones', 'Contact']];
    const colW = (W - 2 * M) / cols.length;
    const spines = cols.map((_, c) => M + c * colW + 18);
    cv.path([[homeDrop, L1[0].b], [homeDrop, bus2]], lw);
    cv.path([[spines[0], bus2], [spines.at(-1), bus2]], lw);
    let n = 0, maxY = 0;
    cols.forEach((col, c) => {
      let last = 0;
      col.forEach((label, i) => {
        n += 1;
        const yy = bus2 + 22 + i * (H2 + 12);
        const p = pill(cv, spines[c] + 22, yy, H2, `01.${n}`, label, C.teal);
        cv.path([[spines[c], p.cy], [p.x, p.cy]], lw);
        last = p.cy; maxY = Math.max(maxY, p.b);
      });
      cv.path([[spines[c], bus2], [spines[c], last]], lw);
    });
    note(cv, M + 4, maxY + 30, 'Sections 01.1-01.10 are the scroll order of the one-page home (#top ... #contact).');
    note(cv, M + 4, maxY + 50, 'Same structure in /ru/ and /kk/. Any unknown URL gets /404.html (ErrorDocument 404 in .htaccess).');
    return { svg: cv.svg(maxY + 62, 'Sitemap of yernazar.freedev.app'), geo: cv.geo };
  }

  // ---------- sequence diagrams ----------
  function sequence({ title, participants, steps }) {
    const cv = Canvas();
    const L = S.size.label, TOP = 10, HEAD_H = 46, ROW = 50, BR = 11.5;
    const P = participants.map((p) => ({ ...p, w: Math.max(120, tw(p.label, S.size.head, 700) + 32) }));
    const idx = Object.fromEntries(P.map((p, i) => [p.id, i]));
    const flat = [];
    const walk = (list) => list.forEach((s) => { if (s.alt) s.alt.forEach((b) => walk(b.steps)); else flat.push(s); });
    walk(steps);
    // each label sits next to its source lifeline, so the gap on that side must hold it
    const gaps = P.slice(1).map((p, i) => (P[i].w + p.w) / 2 + 24);
    let selfRight = 0;
    flat.forEach((s) => {
      const a = idx[s.from], b = idx[s.to];
      const need = 26 + tw(s.label, L) + 16;
      if (a === b) { const sneed = 52 + tw(s.label, L) + 16; if (a === P.length - 1) selfRight = Math.max(selfRight, sneed - P[a].w / 2); else gaps[a] = Math.max(gaps[a], sneed); }
      else if (b > a) gaps[a] = Math.max(gaps[a], need);
      else gaps[a - 1] = Math.max(gaps[a - 1], need);
    });
    const natural = M + P[0].w / 2 + gaps.reduce((a, b) => a + b, 0) + P.at(-1).w / 2 + M + selfRight;
    const extra = Math.max(0, W - natural) / gaps.length;
    const xs = [M + P[0].w / 2];
    gaps.forEach((g) => xs.push(xs.at(-1) + g + extra));
    const fx0 = 6, fx1 = W - 6;
    // vertical layout pass
    let y = TOP + HEAD_H + 26;
    const draw = [];
    let num = 0;
    const place = (list) => list.forEach((s) => {
      if (s.alt) {
        const top = y; draw.push({ kind: 'frameTop', y: top, guard: s.alt[0].cond });
        y += 40;
        s.alt.forEach((br, bi) => {
          if (bi) { y -= 6; draw.push({ kind: 'else', y, guard: br.cond }); y += 40; }
          place(br.steps);
        });
        draw.push({ kind: 'frameEnd', top, y: y - 14 }); y += 18;
      } else {
        num += 1;
        draw.push({ kind: 'msg', s, y: y + 14, num });
        y += s.from === s.to ? ROW + 16 : ROW;
      }
    });
    place(steps);
    const H = y + 6;
    P.forEach((p, i) => cv.path([[xs[i], TOP + HEAD_H], [xs[i], H]], { stroke: C.life, sw: S.lw.lifeline, dash: '6 5', track: false }));
    // alt frames: teal outline, teal tab with white "alt", guards in teal italic on one line
    draw.filter((d) => d.kind === 'frameEnd').forEach((d) => cv.rect(fx0, d.top, fx1 - fx0, d.y - d.top, { fill: 'none', stroke: C.teal, sw: S.lw.frame, rx: 6 }));
    const tabW = tw('alt', L, 700) + 26;
    const guard = (gy, text, withTab) => {
      let x = fx0 + 10;
      if (withTab) {
        cv.raw(`<path d="M${fx0} ${gy + 6} Q${fx0} ${gy} ${fx0 + 6} ${gy} H${fx0 + tabW} V${gy + 18} L${fx0 + tabW - 8} ${gy + 26} H${fx0} Z" fill="${C.teal}"/>`);
        cv.text(fx0 + 10, gy + 18, 'alt', { size: L, weight: 700, fill: C.white, owner: 'tab' });
        x = fx0 + tabW + 10;
      }
      const w = tw(text, S.size.note, 400, 'italic');
      const fit = xs.findIndex((lx, i) => i < xs.length - 1 && xs[i + 1] - lx - 28 >= w && lx + 12 >= x);
      if (fit >= 0) x = xs[fit] + 12;
      else cv.rect(x - 4, gy + 5, w + 8, 20, { fill: C.white });
      cv.text(x, gy + 19, text, { size: S.size.note, fill: C.teal, style: 'italic', weight: 700, owner: 'guard' });
    };
    draw.forEach((d) => {
      if (d.kind === 'frameTop') guard(d.y, d.guard, true);
      if (d.kind === 'else') { cv.path([[fx0, d.y], [fx1, d.y]], { stroke: C.teal, sw: S.lw.frame * 0.75, dash: '7 5', track: false }); guard(d.y, d.guard, false); }
    });
    // heads: charcoal boxes for system parts, teal for the person
    P.forEach((p, i) => {
      const id = `head ${p.id}`;
      const b = cv.rect(xs[i] - p.w / 2, TOP, p.w, HEAD_H, { fill: p.actor ? C.teal : C.charcoal, rx: S.radius.box, id });
      cv.text(xs[i], TOP + HEAD_H / 2 + S.size.head * 0.36, p.label, { size: S.size.head, weight: 700, fill: C.white, anchor: 'middle', owner: id, within: b });
    });
    // messages: dark 2 px arrows, replies dashed with an open head, the step badge on the source lifeline
    draw.filter((d) => d.kind === 'msg').forEach(({ s, y: my, num: n }) => {
      const a = idx[s.from], b = idx[s.to];
      const xa = xs[a], xb = xs[b];
      const o = { sw: S.lw.message, dash: s.reply ? '7 5' : '', end: s.reply ? 'open' : 'arrow' };
      if (a === b) {
        cv.path([[xa + BR + 4, my], [xa + 40, my], [xa + 40, my + 20], [xa + 4, my + 20]], o);
        note(cv, xa + 52, my + 15, s.label, { fill: C.ink, style: 'normal' });
      } else {
        const dir = Math.sign(xb - xa);
        cv.path([[xa + dir * (BR + 4), my], [xb - dir * 2, my]], o);
        cv.text(dir > 0 ? xa + 26 : xa - 26, my - 10, s.label, { size: L, anchor: dir > 0 ? 'start' : 'end' });
      }
      badge(cv, xa, my, BR, String(n), { disc: C.teal });
    });
    // legend
    const ly = H + 30;
    legend(cv, ly, [
      { label: 'message', end: 'arrow' },
      { label: 'reply', end: 'open', dash: '7 5' },
      { swatch: C.teal, label: 'person' },
      { swatch: C.charcoal, label: 'system part' },
      { badge: '1', label: 'step (see the notes)' }
    ]);
    return { svg: cv.svg(ly + 16, title), geo: cv.geo };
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
        { cond: '[JavaScript on, the hash is a home section]', steps: [{ from: 'LS', to: 'LS', label: 'href = /kk/#projects' }] },
        { cond: '[no JavaScript, or Privacy or 404 page]', steps: [{ from: 'LS', to: 'LS', label: 'keep the pre-built href' }] }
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
      { id: 'M', label: 'Mail app / clipboard' }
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

  // ---------- component diagrams ----------
  // Lay out a row of boxes left to right from x0 with a fixed gap; returns the boxes by id.
  function row(cv, x0, y, defs, gap) {
    const out = {};
    let x = x0;
    defs.forEach((d) => { if (d.x != null) x = d.x; out[d.id] = box(cv, x, y, d); x = out[d.id].r + (d.gapAfter ?? gap); });
    return out;
  }
  const comp = { stroke: C.line, sw: S.lw.message };
  const uses = { stroke: C.line, sw: S.lw.message, dash: '7 5', end: 'open' };

  function componentsStructure() {
    const cv = Canvas();
    const ch = C.charcoal;
    // Pages
    band(cv, 8, 128, 'Pages', { lx: 22, bottom: true });
    const P = row(cv, 28, 26, [
      { id: 'root', title: 'index.astro', lines: ['redirect to /en/'], fill: ch },
      { id: 'home', title: '[lang]/index.astro', lines: ['en, ru, kk'], fill: ch },
      { id: 'priv', title: '[lang]/privacy.astro', lines: ['en, ru, kk'], fill: ch },
      { id: 'nf', title: '404 pages', lines: ['[lang]/404.astro', '404.astro (root)'], fill: ch }
    ], 20);
    // Layout: Base wraps every page except the redirect
    const corridor = P.home.x + 24;
    band(cv, 156, 112, 'Layout', { lx: 22 });
    const base = box(cv, corridor + 30, 178, { id: 'base', title: 'layouts/Base.astro', lines: ['html lang, meta, hreflang, canonical, skip link'], fill: ch, w: P.nf.x + 60 - corridor - 30 });
    [P.home.r - 30, P.priv.cx, P.nf.x + 34].forEach((x) => cv.path([[x, x === P.priv.cx ? P.priv.b : x < P.priv.x ? P.home.b : P.nf.b], [x, base.y]], { ...comp, end: 'arrow' }));
    note(cv, P.priv.cx + 8, 150, 'wraps');
    // Components
    const cy0 = 288, ch0 = 192;
    band(cv, cy0, ch0, 'Components', { bottom: true });
    const R = row(cv, 28, cy0 + 40, [
      { id: 'card', title: 'ProfileCard' },
      { id: 'sec', title: 'Section components', lines: ['Hero, Teaching, Projects,', 'About, Education, Subjects,', 'What I Use, Beyond,', 'Milestones, Contact'] },
      { id: 'foot', title: 'Footer' },
      { id: 'dock', title: 'Dock', gapAfter: 44 },
      { id: 'ls', title: 'LangSwitch' }
    ], 22);
    const shared = box(cv, R.foot.x, R.sec.b - 60, { id: 'shared', title: 'Shared parts', lines: ['Row, SectionHeading, Icon'] });
    // the home page composes the profile card and the sections
    const busY = cy0 + 18;
    cv.path([[corridor, P.home.b], [corridor, R.sec.y]], { ...comp, start: 'diamond', end: 'open' });
    cv.path([[corridor, busY], [R.card.cx, busY], [R.card.cx, R.card.y]], { ...comp, end: 'open' });
    // Base composes Footer and Dock, the Dock composes LangSwitch
    cv.path([[R.foot.cx, base.b], [R.foot.cx, R.foot.y]], { ...comp, start: 'diamond', end: 'open' });
    cv.path([[R.dock.cx, base.b], [R.dock.cx, R.dock.y]], { ...comp, start: 'diamond', end: 'open' });
    cv.path([[R.dock.r, R.dock.cy], [R.ls.x, R.ls.cy]], { ...comp, start: 'diamond', end: 'open' });
    // the sections and the 404 pages use the shared parts
    cv.path([[R.sec.r, shared.cy], [shared.x, shared.cy]], uses);
    const rx = W - 26;
    cv.path([[P.nf.r, P.nf.cy], [rx, P.nf.cy], [rx, shared.cy + 10], [shared.r, shared.cy + 10]], uses);
    note(cv, rx - 8, shared.cy + 2, 'uses', { anchor: 'end' });
    legend(cv, cy0 + ch0 + 32, [
      { label: 'contains', start: 'diamond', end: 'open' },
      { label: 'wraps', end: 'arrow' },
      { label: 'uses', end: 'open', dash: '7 5' },
      { swatch: ch, label: 'page or layout' },
      { swatch: C.teal, label: 'component' }
    ]);
    return { svg: cv.svg(cy0 + ch0 + 48, 'Component diagram, part 1: pages, layout and components'), geo: cv.geo };
  }

  function componentsData() {
    const cv = Canvas();
    const ch = C.charcoal;
    const yA = 8, yB = 170, yC = 332;
    band(cv, yA, 132, 'Components', { lx: 22 });
    band(cv, yB, 140, 'Config and i18n', { lx: 22, bottom: true });
    band(cv, yC, 168, 'Scripts and styles', { lx: 22, bottom: true });
    // the i18n module sits between the two things it loads; config/site.ts is under the sections that use it
    const cfgDefs = [
      { id: 'site', title: 'config/site.ts', lines: ['URLs, socials, e-mail', 'images, form key'] },
      { id: 'dict', title: 'en.ts, ru.ts, kk.ts', lines: ['all text, alt, meta'] },
      { id: 'i18n', title: 'i18n/index.ts', lines: ['getDict(locale)', 'localePath()'] },
      { id: 'cfg', title: 'i18n/config.ts', lines: ['locales en, ru, kk', 'defaultLocale en'] }
    ];
    const total = cfgDefs.reduce((a, d) => a + boxW(d.title, d.lines), 0);
    const K = row(cv, 28, yB + 18, cfgDefs, (W - 2 * 28 - total) / 3);
    const lsW = boxW('LangSwitch');
    const T = row(cv, 28, yA + 34, [
      { id: 'sec', title: 'Section components', lines: ['all visible content'], x: 28, w: K.i18n.x + 32 - 28 },
      { id: 'base', title: 'Base.astro', lines: ['head, dock,', 'footer'], fill: ch, x: K.i18n.x + 46 },
      { id: 'ls', title: 'LangSwitch', x: K.cfg.r - lsW }
    ], 0);
    const ny = yB - 9;
    cv.path([[K.site.cx, T.sec.b], [K.site.cx, K.site.y]], uses);
    note(cv, K.site.cx + 8, ny, 'links, e-mail, images');
    cv.path([[K.i18n.x + 16, T.sec.b], [K.i18n.x + 16, K.i18n.y]], uses);
    note(cv, K.i18n.x + 8, ny, 'reads text', { anchor: 'end' });
    cv.path([[T.base.x + 16, T.base.b], [T.base.x + 16, K.i18n.y]], uses);
    note(cv, T.base.x + 24, ny, 'reads text');
    cv.path([[T.ls.cx, T.ls.b], [T.ls.cx, K.cfg.y]], uses);
    note(cv, T.ls.cx + 8, ny + 1, 'locales', {});
    cv.path([[K.i18n.x, K.i18n.cy + 8], [K.dict.r, K.i18n.cy + 8]], { ...comp, end: 'arrow' });
    note(cv, K.dict.r + 6, K.i18n.cy, '1..3');
    cv.path([[K.i18n.r, K.i18n.cy + 8], [K.cfg.x, K.i18n.cy + 8]], { ...comp, end: 'arrow' });
    // Base bundles the scripts and imports the styles: over the top and down the right margin, so nothing is crossed
    const X = row(cv, 0, yC + 34, [
      { id: 'js', title: 'scripts/*.ts', lines: ['motion.ts (GSAP)', 'smooth-scroll.ts (Lenis)', 'projects-preview.ts', 'kbtu-theme.ts, contact.ts'], x: 330 },
      { id: 'css', title: 'styles/*.css', lines: ['tokens.css, global.css,', 'fonts.css'] }
    ], 50);
    const rm = W - 16, top = yA + 16, yr = yC + 14;
    cv.path([[T.base.r - 24, T.base.y], [T.base.r - 24, top], [rm, top], [rm, yr], [X.js.cx, yr], [X.js.cx, X.js.y]], uses);
    cv.path([[X.css.cx, yr], [X.css.cx, X.css.y]], uses);
    note(cv, X.js.cx - 8, X.js.y - 6, 'bundles', { anchor: 'end' });
    note(cv, X.css.cx - 8, X.css.y - 6, 'imports', { anchor: 'end' });
    const ly = yC + 168 + 32;
    legend(cv, ly, [
      { label: 'depends on (import)', end: 'open', dash: '7 5' },
      { label: 'loads', end: 'arrow' },
      { swatch: ch, label: 'layout' },
      { swatch: C.teal, label: 'component or module' }
    ]);
    return { svg: cv.svg(ly + 16, 'Component diagram, part 2: content, configuration, scripts and styles'), geo: cv.geo };
  }

  // ---------- deployment ----------
  function deployment() {
    const cv = Canvas();
    const ch = C.charcoal;
    const mac = box(cv, 28, 150, { id: 'mac', title: "Student's Mac", lines: ['src/ + tests/'], fill: ch });
    const res = box(cv, 28, 14, { id: 'res', title: 'tests/results/', lines: ['Playwright + axe'] });
    const gh = box(cv, 28, 330, { id: 'gh', title: 'GitHub', lines: ['Yernazar-KBTU/portfolio-tsis1', 'tag v1.0-submission'], fill: ch });
    const dist = box(cv, 330, 150, { id: 'dist', title: 'dist/', lines: ['HTML, CSS, JS, fonts', '.htaccess'] });
    const host = box(cv, 330, 330, { id: 'host', title: 'InfinityFree htdocs/', lines: ['Apache + .htaccess', 'HTTPS, HSTS, CSP, 404'], fill: ch });
    const vis = box(cv, W - 28 - boxW("Visitor's browser", ['yernazar.freedev.app']), 330, { id: 'vis', title: "Visitor's browser", lines: ['yernazar.freedev.app'], fill: ch });
    const a = { ...comp, end: 'arrow' };
    const y = mac.y + 30;
    cv.path([[mac.r, y], [dist.x, y]], a); note(cv, mac.r + 12, y - 10, 'npm run build');
    cv.path([[dist.x + 40, dist.b], [dist.x + 40, host.y]], a); note(cv, dist.x + 52, (dist.b + host.y) / 2 + 5, 'ZIP or FTP upload');
    const y2 = host.y + 30;
    cv.path([[host.r, y2], [vis.x, y2]], a); note(cv, (host.r + vis.x) / 2, y2 + 22, 'HTTPS', { anchor: 'middle' });
    cv.path([[mac.x + 40, mac.b], [mac.x + 40, gh.y]], a); note(cv, mac.x + 52, (mac.b + gh.y) / 2 + 5, 'git push + tag');
    cv.path([[mac.x + 40, mac.y], [mac.x + 40, res.b]], a); note(cv, mac.x + 52, (res.b + mac.y) / 2 + 5, 'npm test');
    const ty = mac.y - 26;
    cv.path([[vis.cx, vis.y], [vis.cx, ty], [mac.r - 24, ty], [mac.r - 24, mac.y]], { ...uses });
    note(cv, dist.x + 10, ty - 9, 'npm run test:live checks the public site');
    legend(cv, 470, [
      { label: 'build, upload, request', end: 'arrow' },
      { label: 'live test', end: 'open', dash: '7 5' },
      { swatch: ch, label: 'machine or service' },
      { swatch: C.teal, label: 'files' }
    ]);
    return { svg: cv.svg(486, 'Deployment and release flow'), geo: cv.geo };
  }

  // ---------- wireframes (desktop and phone side by side) ----------
  function wireframes() {
    const cv = Canvas();
    const ch = C.charcoal;
    const block = (x, y, w, h, id, lines, { tag = null, bold = 0, top = 0 } = {}) => {
      const b = cv.rect(x, y, w, h, { fill: C.group, stroke: C.groupLine, sw: 1, rx: 8, id });
      let ty = y + 21 + top, tx = x + 10;
      if (tag) {
        const t = tag.split(' ');
        t.forEach((s) => {
          const pw = tw(s, 13, 700) + 16;
          const p = cv.rect(tx, y + 8, pw, 20, { fill: C.teal, rx: 10, id: `${id} ${s}` });
          cv.text(tx + 8, y + 22.5, s, { size: 13, weight: 700, fill: C.white, owner: p.id, within: p });
          tx += pw + 6;
        });
        ty = y + 46; tx = x + 10;
      }
      lines.forEach((l, i) => cv.text(tx, ty + i * 19, l, { size: i < bold ? S.size.label : S.size.note, weight: i < bold ? 700 : 400, fill: C.ink, owner: id, within: b }));
      return b;
    };
    const dock = (cx, y, w, n, small) => {
      const b = cv.rect(cx - w / 2, y, w, 30, { fill: ch, rx: 15, id: `dock ${cx}` });
      for (let i = 0; i < n; i++) cv.circle(b.x + 18 + i * 17, y + 15, 5, C.white);
      const lx = b.x + 18 + n * 17;
      const en = cv.rect(lx, y + 5, 30, 20, { fill: C.teal, rx: 10 });
      cv.text(en.cx, y + 19.5, 'EN', { size: 12.5, weight: 700, fill: C.white, anchor: 'middle', owner: b.id, within: b });
      cv.text(lx + 36, y + 19.5, small ? 'RU KZ' : 'RU   KZ', { size: 12.5, weight: 700, fill: C.white, owner: b.id, within: b });
    };
    // desktop frame
    cv.text(M + 6, 24, 'Desktop (1440 px)', { size: S.size.title, weight: 700, fill: C.charcoal });
    const D = cv.rect(M, 36, 500, 600, { fill: C.white, stroke: ch, sw: S.lw.outline, rx: 14 });
    dock(D.cx, D.y + 14, 290, 7);
    block(D.x + 14, D.y + 60, 160, 290, 'card', ['Yernazar', 'Altynbekov', 'aka Kirishima', 'ENTJ-T badge', 'bio, social icons'], { top: 118, bold: 2 });
    const ph1 = cv.rect(D.x + 34, D.y + 76, 120, 92, { fill: C.white, stroke: C.groupLine, sw: 1, rx: 8, id: 'card photo' });
    cv.text(ph1.cx, ph1.cy + 5, 'photo', { size: S.size.note, fill: C.note, anchor: 'middle', owner: 'card photo', within: ph1 });
    note(cv, D.x + 14, D.y + 372, 'sticky while', {});
    note(cv, D.x + 14, D.y + 391, 'scrolling', {});
    const rx = D.x + 188, rw = D.r - 14 - rx;
    const hero = cv.rect(rx, D.y + 60, rw, 104, { fill: C.group, stroke: C.groupLine, sw: 1, rx: 8, id: 'hero' });
    cv.text(rx + 12, D.y + 88, 'SLEEP?', { size: 20, weight: 700, fill: C.charcoal, owner: 'hero', within: hero });
    cv.text(rx + 12, D.y + 112, 'NOT FOUND (404)', { size: 20, weight: 700, fill: C.teal, owner: 'hero', within: hero });
    cv.text(rx + 12, D.y + 134, 'lead line, stats 24 / 0 / 3', { size: S.size.note, owner: 'hero', within: hero });
    cv.text(rx + 12, D.y + 153, '2 feature cards', { size: S.size.note, owner: 'hero', within: hero });
    const secs = [
      ['#teaching', ['24 students, 0 failed, 4 h']],
      ['#projects', ['rows + cursor-following preview']],
      ['#about #education', ['timeline: School No. 35, KBTU']],
      ['#subjects #skills', ['course cards, What I Use']],
      ['#beyond #milestones #contact', ['gym stats, plans, e-mail + Copy']]
    ];
    let yy = D.y + 176;
    secs.forEach(([tag, lines], i) => { block(rx, yy, rw, 62, `d${i}`, lines, { tag }); yy += 72; });
    note(cv, rx, D.b - 12, 'footer: privacy link, credit');
    // phone frame
    const px = 560;
    cv.text(px + 6, 24, 'Phone (390 px)', { size: S.size.title, weight: 700, fill: C.charcoal });
    const Ph = cv.rect(px, 36, W - M - px, 600, { fill: C.white, stroke: ch, sw: S.lw.outline, rx: 22 });
    dock(Ph.cx, Ph.y + 14, Ph.w - 24, 3, true);
    const pw = Ph.w - 24, pxx = Ph.x + 12;
    block(pxx, Ph.y + 56, pw, 118, 'pcard', ['Yernazar', 'Altynbekov', 'aka Kirishima'], { top: 50, bold: 2 });
    const ph2 = cv.rect(pxx + 10, Ph.y + 64, 70, 42, { fill: C.white, stroke: C.groupLine, sw: 1, rx: 6, id: 'pcard photo' });
    cv.text(ph2.cx, ph2.cy + 5, 'photo', { size: S.size.note, fill: C.note, anchor: 'middle', owner: 'pcard photo', within: ph2 });
    const ph = cv.rect(pxx, Ph.y + 184, pw, 84, { fill: C.group, stroke: C.groupLine, sw: 1, rx: 8, id: 'phero' });
    cv.text(pxx + 10, Ph.y + 208, 'SLEEP?', { size: 17, weight: 700, fill: C.charcoal, owner: 'phero', within: ph });
    cv.text(pxx + 10, Ph.y + 228, 'NOT FOUND', { size: 17, weight: 700, fill: C.teal, owner: 'phero', within: ph });
    cv.text(pxx + 10, Ph.y + 252, 'stats 24 / 0 / 3', { size: S.size.note, owner: 'phero', within: ph });
    block(pxx, Ph.y + 278, pw, 62, 'pt', ['proof block'], { tag: '#teaching' });
    block(pxx, Ph.y + 350, pw, 62, 'pp', ['inline thumbnail'], { tag: '#projects' });
    block(pxx, Ph.y + 422, pw, 120, 'pr', ['about, education,', 'subjects, what I use,', 'beyond, milestones,', 'contact, footer'], {});
    note(cv, pxx, Ph.b - 18, 'one column');
    return { svg: cv.svg(650, 'Low-fidelity wireframes: desktop and phone'), geo: cv.geo };
  }

  // ---------- check ----------
  function check(geo) {
    const errs = [...geo.errs];
    const hit = (a, b, pad = 0) => a.x0 < b.x1 - pad && a.x1 > b.x0 + pad && a.y0 < b.y1 - pad && a.y1 > b.y0 + pad;
    const segBox = ([p, q]) => ({ x0: Math.min(p[0], q[0]) - 1.5, x1: Math.max(p[0], q[0]) + 1.5, y0: Math.min(p[1], q[1]) - 1.5, y1: Math.max(p[1], q[1]) + 1.5 });
    const pt = (s) => s.map((p) => p.map(Math.round).join(',')).join(' -> ');
    geo.texts.forEach((t, i) => {
      geo.texts.slice(i + 1).forEach((u) => { if (hit(t, u)) errs.push(`text "${t.s}" overlaps text "${u.s}"`); });
      geo.segs.forEach((s) => { if (hit(t, segBox(s))) errs.push(`text "${t.s}" touches a line at ${pt(s)}`); });
      const mine = (b) => t.owner && (b.id === t.owner || t.owner.startsWith(`${b.id} `) || b.id.startsWith(`${t.owner} `));
      geo.boxes.forEach((b) => { if (!mine(b) && hit(t, b)) errs.push(`text "${t.s}" overlaps box "${b.id}"`); });
      if (t.within) {
        const w = t.within, x0 = w.x0 ?? w.x, y0 = w.y0 ?? w.y, x1 = w.x1 ?? w.r, y1 = w.y1 ?? w.b;
        if (t.x0 < x0 + 2 || t.x1 > x1 - 2 || t.y0 < y0 || t.y1 > y1) errs.push(`text "${t.s}" is not inside its box`);
      }
      if (t.x0 < 2 || t.x1 > W - 2) errs.push(`text "${t.s}" is outside the figure`);
    });
    geo.boxes.forEach((b, i) => geo.boxes.slice(i + 1).forEach((c) => {
      const nested = b.id.startsWith(`${c.id} `) || c.id.startsWith(`${b.id} `);
      if (!nested && hit(b, c)) errs.push(`box "${b.id}" overlaps box "${c.id}"`);
    }));
    // connectors must not run through boxes; they may only touch the edge where they start or end
    geo.segs.forEach((s) => geo.boxes.forEach((b) => {
      const inner = { x0: b.x0 + 3, x1: b.x1 - 3, y0: b.y0 + 3, y1: b.y1 - 3 };
      const sb = { x0: Math.min(s[0][0], s[1][0]), x1: Math.max(s[0][0], s[1][0]), y0: Math.min(s[0][1], s[1][1]), y1: Math.max(s[0][1], s[1][1]) };
      if (sb.x0 < inner.x1 && sb.x1 > inner.x0 && sb.y0 < inner.y1 && sb.y1 > inner.y0) errs.push(`line ${pt(s)} crosses box "${b.id}"`);
    }));
    const H = (s) => s[0][1] === s[1][1], V = (s) => s[0][0] === s[1][0];
    geo.segs.forEach((h) => { if (!H(h)) return; geo.segs.forEach((v) => {
      if (!V(v)) return;
      const x = v[0][0], y = h[0][1];
      const inH = x > Math.min(h[0][0], h[1][0]) + 1 && x < Math.max(h[0][0], h[1][0]) - 1;
      const inV = y > Math.min(v[0][1], v[1][1]) + 1 && y < Math.max(v[0][1], v[1][1]) - 1;
      if (inH && inV) errs.push(`lines cross at ${Math.round(x)},${Math.round(y)}`);
    }); });
    return errs;
  }

  window.UML = { sitemap, seqLanguage, seqContact, componentsStructure, componentsData, deployment, wireframes, check };
})();
