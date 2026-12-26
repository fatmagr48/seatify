import { cityLabel } from '../../utils/messages';
import { BUS_IMAGE } from '../../components/busImage';

/*
 * Tanıtım sayfasının çizim katmanları (hepsi süs: aria-hidden ebeveynin içinde).
 * Renkler landing.css değişkenlerinden gelir. Hareketi journeyMotion.js verir;
 * buradaki bileşenler hem hareketli sahnede hem de sabit modda aynı kalır.
 */

/** Zemin rengi: hareketli modda üç katman üst üste (opaklıkla geçiş), sabit modda tek renk */
export function Sky({ tone }) {
  if (tone !== 'all') return <div className={`sf-sky sf-sky--${tone}`} />;
  return (
    <>
      <div className="sf-sky sf-sky--blue" />
      <div className="sf-sky sf-sky--mint" data-layer="sky-mint" />
      <div className="sf-sky sf-sky--cream" data-layer="sky-cream" />
    </>
  );
}

// x, y: sahnenin yüzdesi; w: genişlik (sahne genişliğinin yüzdesi); depth: hız katmanı
const CLOUDS = [
  { x: 6, y: 12, w: 13, depth: 'far' },
  { x: 74, y: 7, w: 15, depth: 'far', extra: true },
  { x: 48, y: 3, w: 8, depth: 'far', extra: true },
  { x: 24, y: 30, w: 9, depth: 'near' },
  { x: 82, y: 32, w: 11, depth: 'near' },
];

function CloudShape() {
  return (
    <svg viewBox="0 0 120 52" preserveAspectRatio="xMidYMax meet">
      <path d="M14 52a14 14 0 0 1 0-28 20 20 0 0 1 30-14 26 26 0 0 1 46 6 18 18 0 0 1 16 36z" />
    </svg>
  );
}

export function Clouds() {
  return (
    <div className="sf-clouds">
      {CLOUDS.map((c) => (
        <div
          key={`${c.x}-${c.y}`}
          className={`sf-cloud${c.extra ? ' is-extra' : ''}`}
          data-depth={c.depth}
          style={{ left: `${c.x}%`, top: `${c.y}%`, width: `${c.w}%` }}
        >
          <CloudShape />
        </div>
      ))}
    </div>
  );
}

/** Üç tepe katmanı: uzak (ufukta), orta ve yakın; farklı hızlarda kayarlar */
export function Hills() {
  return (
    <div className="sf-hills">
      <svg className="sf-hill sf-hill--far is-extra" data-layer="hill-far" viewBox="0 0 1200 120" preserveAspectRatio="none">
        <path d="M0 120V70c120-40 220-60 340-30s200 50 320 10 260-60 380-20c70 20 120 30 160 20v70z" />
      </svg>
      <svg className="sf-hill sf-hill--mid" data-layer="hill-mid" viewBox="0 0 1200 300" preserveAspectRatio="none">
        <path d="M0 300V90C160 30 300 20 460 60s280 70 420 30S1100 10 1200 40v260z" />
      </svg>
      <svg className="sf-hill sf-hill--near" data-layer="hill-near" viewBox="0 0 1200 200" preserveAspectRatio="none">
        <path d="M0 200V70c140 50 300 70 470 30S800 0 960 30s180 50 240 40v130z" />
      </svg>
    </div>
  );
}

/**
 * Kara + perspektif yol + şehir tabelaları.
 * Düz kara (sf-ground) 3D katmanın DIŞINDA ve önce boyanır: aynı 3D bağlamda olsaydı z=0'daki
 * kara, ufka doğru (negatif z) uzanan yolu ve tabelaları derinlik sıralamasında örterdi.
 */
export function Land({ cities }) {
  return (
    <>
    <div className="sf-ground" />
    <div className="sf-land" data-layer="land">
      <div className="sf-road" data-layer="road">
        <div className="sf-road__dashes" data-layer="dashes">
          {Array.from({ length: 28 }, (_, i) => <i key={i} />)}
        </div>
      </div>
      {cities.map((city, i) => (
        <div
          key={city}
          className="sf-sign"
          data-sign={i}
          data-side={i % 2 ? 'right' : 'left'}
          style={{ '--z': `${-250 - i * 700}px` }}
        >
          <span className="sf-sign__board">
            <span className="sf-sign__arrow">{i % 2 ? '→' : '←'}</span>
            {cityLabel(city)}
          </span>
          <span className="sf-sign__pole" />
        </div>
      ))}
    </div>
    </>
  );
}

/** Otobüs: dış kutu konum/ölçek, iç kutu sallanma; gölge sallanmaz */
export function LandingBus() {
  return (
    <div className="sf-lbus" data-layer="bus">
      <span className="sf-lbus__shadow" data-layer="bus-shadow" />
      <div className="sf-lbus__body" data-layer="bus-body">
        <img
          src={BUS_IMAGE.src}
          alt=""
          width={BUS_IMAGE.width}
          height={BUS_IMAGE.height}
          decoding="async"
          fetchPriority="high"
          draggable="false"
        />
      </div>
    </div>
  );
}
