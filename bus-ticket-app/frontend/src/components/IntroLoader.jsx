import { useEffect, useRef, useState } from 'react';
import { markIntroSeen } from './introState';

// Zamanlama (toplam en fazla 1.5 sn):
//   COUNT_MS  -> sayaç 0'dan 100'e
//   SPREAD_MS -> kareler merkezden kenara doğru sırayla kaybolur (en uzaktaki karenin gecikmesi)
//   CELL_MS   -> tek bir karenin kaybolma süresi (seatify.css .sf-intro__cell ile aynı)
const COUNT_MS = 750;
const SPREAD_MS = 380;
const CELL_MS = 260;
const EXIT_MS = SPREAD_MS + CELL_MS;      // 640
const LIMIT_MS = 1500;                     // güvenlik sınırı

const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

// Ekranı kaplayan kare ızgara. Her karenin merkeze uzaklığı 0..1 arası --d değişkeninde.
function buildGrid() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const size = w < 760 ? 32 : 44;
  const cols = Math.ceil(w / size);
  const rows = Math.ceil(h / size);
  const cx = (cols - 1) / 2;
  const cy = (rows - 1) / 2;
  const max = Math.hypot(cx, cy) || 1;
  const cells = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      cells.push((Math.hypot(c - cx, r - cy) / max).toFixed(3));
    }
  }
  return { size, cols, cells };
}

export default function IntroLoader({ onLeave, onDone }) {
  const [progress, setProgress] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const doneRef = useRef(false);
  const [grid] = useState(buildGrid); // ızgara yalnızca bir kez hesaplanır

  useEffect(() => {
    markIntroSeen();

    let frame;
    let exitTimer;
    const start = performance.now();

    const finish = () => {
      if (doneRef.current) return;
      doneRef.current = true;
      onDone();
    };

    const tick = (now) => {
      const t = Math.min((now - start) / COUNT_MS, 1);
      setProgress(Math.round(easeOutCubic(t) * 100));
      if (t < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        setLeaving(true);
        onLeave?.();
        exitTimer = setTimeout(finish, EXIT_MS);
      }
    };
    frame = requestAnimationFrame(tick);

    // Sekme arka plandaysa requestAnimationFrame durur; 1.5 sn sınırını yine de garanti et
    const safetyTimer = setTimeout(finish, LIMIT_MS);

    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(exitTimer);
      clearTimeout(safetyTimer);
    };
  }, [onLeave, onDone]);

  return (
    <div
      className={`sf-intro${leaving ? ' is-leaving' : ''}`}
      role="status"
      aria-live="off"
      style={{ '--sf-cell': `${grid.size}px`, '--sf-cols': grid.cols, '--sf-spread': `${SPREAD_MS}ms` }}
    >
      <span className="sf-visually-hidden">Loading Seatify</span>

      <div className="sf-intro__grid" aria-hidden="true">
        {grid.cells.map((d, i) => (
          <span key={i} className="sf-intro__cell" style={{ '--d': d }} />
        ))}
      </div>

      <span className="sf-intro__brand" aria-hidden="true">Seatify</span>
      <span className="sf-intro__count" aria-hidden="true">
        {String(progress).padStart(3, '0')}
        <span className="sf-intro__pct">%</span>
      </span>
    </div>
  );
}
