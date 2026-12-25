import { useEffect, useRef, useState } from 'react';
import { markIntroSeen } from './introState';

const COUNT_MS = 1200; // 00 -> 100 sayma süresi
const EXIT_MS = 500;   // yukarı kayma süresi (seatify.css .sf-intro transition ile aynı)
// Toplam: 1200 + 500 = 1700 ms; güvenlik zamanlayıcısı en geç 2000 ms'de kapatır

const STOPS = [25, 50, 75];

// Yavaş başla, hızlan, yavaş bitir
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export default function IntroLoader({ onLeave, onDone }) {
  const [progress, setProgress] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const doneRef = useRef(false);

  useEffect(() => {
    markIntroSeen();

    let frame;
    let exitTimer;
    let safetyTimer;
    const start = performance.now();

    const finish = () => {
      if (doneRef.current) return;
      doneRef.current = true;
      onDone();
    };

    const tick = (now) => {
      const t = Math.min((now - start) / COUNT_MS, 1);
      setProgress(Math.round(easeInOutCubic(t) * 100));
      if (t < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        setLeaving(true);
        onLeave?.();
        exitTimer = setTimeout(finish, EXIT_MS);
      }
    };
    frame = requestAnimationFrame(tick);

    // Sekme arka plandaysa requestAnimationFrame durur; 2 sn sınırını yine de garanti et
    safetyTimer = setTimeout(finish, 2000);

    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(exitTimer);
      clearTimeout(safetyTimer);
    };
  }, [onLeave, onDone]);

  const count = String(progress).padStart(2, '0');

  return (
    <div className={`sf-intro${leaving ? ' is-leaving' : ''}`} role="status" aria-live="off">
      <span className="sf-visually-hidden">Loading Seatify</span>

      <div className="sf-intro__top" aria-hidden="true">
        <span>Preparing your journey</span>
        <span className="sf-intro__count">{count}</span>
      </div>

      <p className="sf-intro__word" aria-hidden="true">SEATIFY</p>

      <div className="sf-road" aria-hidden="true">
        <div className="sf-road__labels">
          <span>Departure</span>
          <span>Arrival</span>
        </div>
        <div className="sf-road__track">
          <div className="sf-road__fill" style={{ transform: `scaleX(${progress / 100})` }} />
          {STOPS.map((s) => (
            <span key={s} className="sf-road__stop" style={{ left: `${s}%` }} />
          ))}
          <span className="sf-road__dot" style={{ left: `${progress}%` }} />
        </div>
      </div>
    </div>
  );
}
