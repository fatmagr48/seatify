// Satır dolgusu: farenin girdiği noktadan yayılan küçük kare hücreler satırı doldurur.
// Hücreler satır ilk kez etkinleşince oluşturulur (sayfa açılışında yüzlerce öğe yaratılmaz).
// Dokunmatikte çalışmaz; "hareketi azalt" açıkken hücre çizilmez, CSS yalnızca zemin rengini değiştirir.
// Durum el.dataset.fill ('on' / boş) ile CSS'e bildirilir; yazı renkleri CSS'tedir.

const CELL = 16;        // kare kenarı (px)
const SPREAD_MS = 170;  // en uzak karenin gecikmesi; tek kare 80ms -> toplam ~250ms

const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function build(el) {
  const { width, height } = el.getBoundingClientRect();
  const cols = Math.ceil(width / CELL);
  const rows = Math.ceil(height / CELL);
  let layer = el.querySelector(':scope > .sf-fill');
  if (layer && layer.dataset.size === `${cols}x${rows}`) return layer;
  if (!layer) {
    layer = document.createElement('span');
    layer.className = 'sf-fill';
    layer.setAttribute('aria-hidden', 'true');
    el.prepend(layer);
  }
  layer.dataset.size = `${cols}x${rows}`;
  layer.style.setProperty('--cols', cols);
  layer.replaceChildren(...Array.from({ length: cols * rows }, () => document.createElement('i')));
  return layer;
}

// Her karenin gecikmesini (x, y) noktasına uzaklığına göre ayarla
function spreadFrom(el, layer, x, y) {
  const cols = Number(layer.style.getPropertyValue('--cols'));
  const cells = layer.children;
  const rows = Math.ceil(cells.length / cols);
  const cx = x / CELL;
  const cy = y / CELL;
  const max = Math.max(
    Math.hypot(cx, cy), Math.hypot(cols - cx, cy), Math.hypot(cx, rows - cy), Math.hypot(cols - cx, rows - cy),
  ) || 1;
  for (let i = 0; i < cells.length; i += 1) {
    const c = i % cols;
    const r = (i - c) / cols;
    const d = Math.hypot(c + 0.5 - cx, r + 0.5 - cy) / max;
    cells[i].style.transitionDelay = `${Math.round(d * SPREAD_MS)}ms`;
  }
}

/** el: satır bağlantısı. Geri dönen fonksiyon dinleyicileri kaldırır. */
export function attachSquareFill(el) {
  const on = (x, y) => {
    if (!reduced()) {
      const layer = build(el);
      spreadFrom(el, layer, x, y);
    }
    el.dataset.fill = 'on';
  };
  const off = (x, y) => {
    const layer = el.querySelector(':scope > .sf-fill');
    if (layer && !reduced()) spreadFrom(el, layer, x, y);
    delete el.dataset.fill;
  };
  const local = (e) => {
    const r = el.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };

  const onEnter = (e) => { if (e.pointerType === 'mouse' || e.pointerType === 'pen') on(...local(e)); };
  const onLeave = (e) => { if (document.activeElement !== el && el.dataset.fill) off(...local(e)); };
  // Klavye odağı: soldan yayılır
  const onFocus = () => { if (el.matches(':focus-visible')) on(0, el.offsetHeight / 2); };
  const onBlur = () => { if (!el.matches(':hover')) off(0, el.offsetHeight / 2); };

  el.addEventListener('pointerenter', onEnter);
  el.addEventListener('pointerleave', onLeave);
  el.addEventListener('focus', onFocus);
  el.addEventListener('blur', onBlur);
  return () => {
    el.removeEventListener('pointerenter', onEnter);
    el.removeEventListener('pointerleave', onLeave);
    el.removeEventListener('focus', onFocus);
    el.removeEventListener('blur', onBlur);
  };
}
