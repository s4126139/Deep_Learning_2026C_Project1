// SVG text audit for the explainer's figures and widgets. Evaluate the whole file as an
// expression in a loaded page (for example, in a browser tool:
// tab.evaluate(fs.readFileSync("explainer/tools/svg_text_audit.js", "utf8"))). It resolves to
//   { svgs, minLabel, minAt, overlaps, clipped, pageOver, widgets }
// overlaps: visible <text> pairs in one SVG whose boxes overlap by more than 15% of the
// smaller box; clipped: text whose box leaves its SVG; minLabel: smallest rendered label
// in CSS px (font size × SVG scale); pageOver: horizontal page overflow in px; widgets:
// each [data-widget] with "ok" when it rendered an SVG or canvas, else "EMPTY".
// Acceptance used for the explainer: no overlaps or clipping except checked false
// positives, minLabel ≥ 11 px at 1280 px and ≥ 10 px at 390 px, pageOver 0.
document.fonts.ready.then(() => new Promise(r => setTimeout(r, 400))).then(() => {
  const res = { svgs: 0, minLabel: 99, minAt: '', overlaps: [], clipped: [] };
  const svgs = [...document.querySelectorAll('main svg')].filter(s => s.getBoundingClientRect().width > 120 && !s.classList.contains('concept-map-svg'));
  svgs.forEach((svg, si) => {
    res.svgs++;
    const sr = svg.getBoundingClientRect();
    const host = svg.closest('[data-widget]') ? 'w:' + svg.closest('[data-widget]').dataset.widget : 'fig' + si;
    const visible = t => t.textContent.trim() && getComputedStyle(t).display !== 'none' && getComputedStyle(t).visibility !== 'hidden' && +getComputedStyle(t).opacity !== 0;
    const texts = [...svg.querySelectorAll('text')].filter(visible);
    const k = svg.viewBox && svg.viewBox.baseVal && svg.viewBox.baseVal.width ? sr.width / svg.viewBox.baseVal.width : 1;
    const boxes = texts.map(t => { const b = t.getBoundingClientRect(); return { t: t.textContent.trim().slice(0, 28), x0: b.left, y0: b.top, x1: b.right, y1: b.bottom, fs: parseFloat(getComputedStyle(t).fontSize) * k }; });
    boxes.forEach(b => { if (b.fs < res.minLabel) { res.minLabel = b.fs; res.minAt = host + ' «' + b.t + '»'; } });
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i], b = boxes[j];
      const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
      if (w > 2 && h > 3) {
        const small = Math.min((a.x1 - a.x0) * (a.y1 - a.y0), (b.x1 - b.x0) * (b.y1 - b.y0));
        if (w * h > 0.15 * small) res.overlaps.push(host + ': «' + a.t + '» × «' + b.t + '»');
      }
    }
    boxes.forEach(b => { if (b.x0 < sr.left - 2 || b.x1 > sr.right + 2 || b.y0 < sr.top - 2 || b.y1 > sr.bottom + 2) res.clipped.push(host + ' «' + b.t + '»'); });
  });
  res.pageOver = document.documentElement.scrollWidth - innerWidth;
  res.widgets = [...document.querySelectorAll('[data-widget]')].map(w => w.dataset.widget + ':' + (w.querySelector('svg,canvas') ? 'ok' : 'EMPTY'));
  return res;
})
