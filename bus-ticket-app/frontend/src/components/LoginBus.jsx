import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from './introState';
import { BUS_IMAGE } from './busImage';

// Giriş sayfasının arkasındaki balon otobüs. Yalnızca Login.jsx kullanır.
// Hareket tamamen CSS değişkenleriyle yapılır (Three.js yok):
//   --rx / --ry : fareye göre eğim (derece, en fazla MAX_TILT)
//   --gx / --gy : cam parlamasının otobüs üzerindeki konumu (%)
// Mobilde, dokunmatik ekranda ve "hareketi azalt" açıkken otobüs sabit durur.

const MAX_TILT = 6;     // derece
const SMOOTH = 0.08;    // her karede hedefe yaklaşma oranı (yumuşak takip)

function canAnimate() {
  if (typeof window === 'undefined') return false;
  if (prefersReducedMotion()) return false;
  if (window.innerWidth < 760) return false;
  return Boolean(window.matchMedia?.('(hover: hover) and (pointer: fine)').matches);
}

/**
 * onPointer(x, y): fare konumu (ekran pikseli). Köşedeki koordinat yazısı için;
 * React yeniden çizimi olmadan güncellenebilsin diye geri çağırma olarak verilir.
 */
export default function LoginBus({ onPointer }) {
  const rootRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    const motion = canAnimate();
    root.dataset.motion = motion ? 'on' : 'off';
    if (!motion) return undefined;

    const target = { rx: 0, ry: 0, gx: 30, gy: 30 };
    const now = { ...target };
    let frame = 0;
    let pointer = null;

    const step = () => {
      frame = 0;
      let moving = false;
      for (const k of Object.keys(target)) {
        const d = target[k] - now[k];
        if (Math.abs(d) > 0.01) {
          now[k] += d * SMOOTH;
          moving = true;
        } else {
          now[k] = target[k];
        }
      }
      root.style.setProperty('--rx', `${now.rx.toFixed(2)}deg`);
      root.style.setProperty('--ry', `${now.ry.toFixed(2)}deg`);
      root.style.setProperty('--gx', `${now.gx.toFixed(1)}%`);
      root.style.setProperty('--gy', `${now.gy.toFixed(1)}%`);
      if (pointer) {
        onPointer?.(pointer.x, pointer.y);
        pointer = null;
      }
      if (moving && !document.hidden) frame = requestAnimationFrame(step);
    };
    const kick = () => {
      if (!frame && !document.hidden) frame = requestAnimationFrame(step);
    };

    const onMove = (e) => {
      // ekranın ortası 0, kenarlar -1..1
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      target.ry = nx * MAX_TILT;
      target.rx = -ny * MAX_TILT;
      // parlama otobüsün üstünde fareyi takip eder
      const r = root.getBoundingClientRect();
      target.gx = Math.min(Math.max(((e.clientX - r.left) / r.width) * 100, -10), 110);
      target.gy = Math.min(Math.max(((e.clientY - r.top) / r.height) * 100, -10), 110);
      pointer = { x: e.clientX, y: e.clientY };
      kick();
    };

    // Sekme gizliyken: CSS süzülmesi durur (data-paused), rAF zaten çalışmaz
    const onVisibility = () => {
      root.dataset.paused = document.hidden ? 'true' : 'false';
      if (!document.hidden) kick();
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    onVisibility();

    return () => {
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('visibilitychange', onVisibility);
      cancelAnimationFrame(frame);
    };
  }, [onPointer]);

  return (
    // Maske, ekrandaki resimle aynı dosyadan gelir (aynı değişken): --bus-src
    <div className="sf-bus" ref={rootRef} aria-hidden="true" style={{ '--bus-src': `url("${BUS_IMAGE.src}")` }}>
      {/* Su: adanın altından yayılan yassı halkalar, güneş yansıması ve turkuaz gölge */}
      <div className="sf-bus__water">
        <span className="sf-bus__ring" />
        <span className="sf-bus__ring" />
        <span className="sf-bus__ring" />
      </div>
      <span className="sf-bus__glint" />
      <span className="sf-bus__shadow" />
      <div className="sf-bus__float">
        <div className="sf-bus__tilt">
          <img
            className="sf-bus__img"
            src={BUS_IMAGE.src}
            alt=""
            width={BUS_IMAGE.width}
            height={BUS_IMAGE.height}
            decoding="async"
            draggable="false"
          />
          {/* parlama: resimle aynı kutuda, resmin alfa kanalıyla maskeli; dışına taşamaz */}
          <span className="sf-bus__glass">
            <span className="sf-bus__glare" />
          </span>
        </div>
      </div>
    </div>
  );
}
