// İnce çizgili SVG ikonlar. Rengi currentColor'dan alır, dolgusu yoktur.
// Hepsi süs amaçlıdır (aria-hidden); anlamı butonun aria-label'ı taşır.

const base = {
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.25,
  strokeLinecap: 'square',
  'aria-hidden': true,
  focusable: false,
};

/** Kalkış ve varışı yer değiştirme: karşılıklı iki ok */
export function SwapIcon(props) {
  return (
    <svg {...base} {...props}>
      <path d="M4 8h15M15 4l4 4-4 4" />
      <path d="M20 16H5M9 12l-4 4 4 4" />
    </svg>
  );
}

/** Onay işareti (seçili koltuk) */
export function CheckIcon(props) {
  return (
    <svg {...base} strokeWidth={2} {...props}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

/** Kapat: çarpı */
export function CloseIcon(props) {
  return (
    <svg {...base} {...props}>
      <path d="M5 5l14 14M19 5L5 19" />
    </svg>
  );
}
