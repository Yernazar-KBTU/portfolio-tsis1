// Projects hover preview (decision D12). One 16:10 card + one round "View" button per section.
// - Fine pointer, >= 810 px: the card and the button follow the cursor with a lerp loop
//   (card k = 12, button k = 7, so the button runs ahead); the card grows in when the cursor enters
//   the list and shrinks out when it leaves; the screenshot strip slides to the hovered row.
// - Keyboard focus: the same preview, anchored next to the focused row.
// - Reduced motion: anchored next to the hovered/focused row, no follow, no slide (CSS).
// - Touch / narrow screens / no JS: nothing here runs; rows show their inline thumbnails.
// The preview is decorative (aria-hidden); rows keep their own link names.

const section = document.querySelector<HTMLElement>('#projects');
const pp = section?.querySelector<HTMLElement>('[data-pp]');
if (section && pp) init(section, pp);

function init(section: HTMLElement, pp: HTMLElement) {
  const list = section.querySelector<HTMLElement>('[data-plist]')!;
  const card = pp.querySelector<HTMLElement>('.pp__card')!;
  const cardInner = pp.querySelector<HTMLElement>('[data-pp-card]')!;
  const btn = pp.querySelector<HTMLElement>('.pp__btn')!;
  const strip = pp.querySelector<HTMLElement>('[data-pp-strip]')!;
  const tiles = Array.from(strip.children) as HTMLElement[];
  const canPreview = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 810px)');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Images load only when the section comes near the viewport.
  let loaded = false;
  const loadImages = () => {
    if (loaded) return;
    loaded = true;
    strip.querySelectorAll<HTMLImageElement>('img[data-src]').forEach((img) => {
      img.src = img.dataset.src!;
      img.removeAttribute('data-src');
    });
  };
  const io = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting) && canPreview.matches) {
        loadImages();
        io.disconnect();
      }
    },
    { rootMargin: '600px 0px' }
  );
  io.observe(section);

  const mouse = { x: 0, y: 0 };
  const cardPos = { x: 0, y: 0 };
  const btnPos = { x: 0, y: 0 };
  let open = false;
  let follow = false; // true while the cursor drives the position
  let anchorRow: HTMLElement | null = null;
  let active = -1;
  let raf = 0;
  let last = 0;

  const put = (el: HTMLElement, p: { x: number; y: number }) => {
    el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
  };
  const jump = (x: number, y: number) => {
    cardPos.x = btnPos.x = mouse.x = x;
    cardPos.y = btnPos.y = mouse.y = y;
    put(card, cardPos);
    put(btn, btnPos);
  };

  // Lerp: pos += (target - pos) / k per 60 fps frame, corrected for the real frame time.
  const tick = (now: number) => {
    const frames = last ? Math.min(now - last, 100) / (1000 / 60) : 1;
    last = now;
    const a = 1 - Math.pow(1 - 1 / 12, frames);
    const b = 1 - Math.pow(1 - 1 / 7, frames);
    cardPos.x += (mouse.x - cardPos.x) * a;
    cardPos.y += (mouse.y - cardPos.y) * a;
    btnPos.x += (mouse.x - btnPos.x) * b;
    btnPos.y += (mouse.y - btnPos.y) * b;
    put(card, cardPos);
    put(btn, btnPos);
    const settled = Math.abs(mouse.x - cardPos.x) + Math.abs(mouse.y - cardPos.y) < 0.2;
    if (follow && !settled) raf = requestAnimationFrame(tick);
    else {
      raf = 0;
      last = 0;
    }
  };
  const kick = () => {
    if (!raf) raf = requestAnimationFrame(tick);
  };

  const setActive = (i: number) => {
    if (i === active) return;
    active = i;
    strip.style.transform = `translateY(${-(i * 100) / tiles.length}%)`;
    tiles.forEach((t, n) => t.classList.toggle('is-active', n === i));
  };

  const show = (row: HTMLElement) => {
    const i = Number(row.dataset.preview);
    if (!Number.isInteger(i)) return hide();
    loadImages();
    setActive(i);
    if (!open) {
      open = true;
      pp.classList.add('is-open');
    }
  };
  const hide = () => {
    if (!open) return;
    open = false;
    follow = false;
    anchorRow = null;
    pp.classList.remove('is-open');
  };

  // Fixed position next to a row: left of it when there is room (desktop two-column layout),
  // otherwise over the right end of the row. Clamped into the viewport.
  const anchorTo = (row: HTMLElement) => {
    anchorRow = row;
    follow = false;
    const r = row.getBoundingClientRect();
    const w = cardInner.offsetWidth;
    const h = cardInner.offsetHeight;
    const gap = 32;
    const x = r.left - gap - w >= 16 ? r.left - gap - w / 2 : r.right - w / 2 - 24;
    // the card sits at translate(-50%, -52%) around this point
    const y = Math.min(Math.max(r.top + r.height / 2, h * 0.52 + 16), window.innerHeight - h * 0.48 - 16);
    jump(x, y);
  };

  const previewRow = (el: Element | null) => {
    const row = el?.closest<HTMLElement>('.prow[data-preview]');
    return row && list.contains(row) ? row : null;
  };

  // ---------- Keyboard ----------
  const keyboardHold = () => {
    const el = document.activeElement;
    return el !== null && el.matches(':focus-visible') && previewRow(el) !== null;
  };
  list.addEventListener('focusin', (e) => {
    const el = e.target as HTMLElement;
    const row = previewRow(el);
    if (!canPreview.matches || !el.matches(':focus-visible')) return;
    if (row) {
      anchorTo(row);
      show(row);
    } else {
      hide();
    }
  });
  list.addEventListener('focusout', (e) => {
    if (!list.contains(e.relatedTarget as Node | null)) hide();
  });

  // Pointer events and scroll hit-testing use the same project rows.
  const syncPointer = (el: Element | null, x: number, y: number) => {
    const row = previewRow(el);
    if (!list.contains(el)) {
      if (!keyboardHold()) hide();
      return;
    }

    // Keep the preview open between rows.
    if (reduce.matches) {
      if (row && anchorRow !== row) anchorTo(row);
    } else if (row || open) {
      if (!open) jump(x, y);
      mouse.x = x;
      mouse.y = y;
      anchorRow = null;
      follow = true;
      kick();
    }
    if (row) show(row);
  };

  // Safari may not fire pointer events when content scrolls under a still mouse.
  let lastX = 0;
  let lastY = 0;
  let hasPointer = false;
  document.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse') return;
      lastX = e.clientX;
      lastY = e.clientY;
      hasPointer = true;
      if (canPreview.matches) syncPointer(e.target as Element, lastX, lastY);
    },
    { passive: true }
  );
  document.documentElement.addEventListener('pointerleave', (e) => {
    if (e.pointerType !== 'mouse') return;
    hasPointer = false;
    if (!keyboardHold()) hide();
  });
  window.addEventListener('blur', () => (hasPointer = false));

  const syncFromPoint = () => {
    if (canPreview.matches && hasPointer) {
      syncPointer(document.elementFromPoint(lastX, lastY), lastX, lastY);
    }
  };

  let scrollRaf = 0;
  let scrollEndTimer = 0;
  const hasScrollEnd = 'onscrollend' in window;
  window.addEventListener(
    'scroll',
    () => {
      if (open && anchorRow) anchorTo(anchorRow); // keyboard / reduced motion: stay next to the row
      if (!scrollRaf)
        scrollRaf = requestAnimationFrame(() => {
          scrollRaf = 0;
          syncFromPoint();
        });
      if (!hasScrollEnd) {
        window.clearTimeout(scrollEndTimer);
        scrollEndTimer = window.setTimeout(syncFromPoint, 120);
      }
    },
    { passive: true }
  );
  if (hasScrollEnd) window.addEventListener('scrollend', syncFromPoint, { passive: true });

  // ---------- Mode switch (resize, docking a mouse, etc.) ----------
  const applyMode = () => {
    section.classList.toggle('is-preview', canPreview.matches);
    if (!canPreview.matches) hide();
  };
  canPreview.addEventListener('change', applyMode);
  applyMode();
}
