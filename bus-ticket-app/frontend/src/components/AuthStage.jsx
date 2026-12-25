import { lazy, Suspense, useCallback, useRef } from 'react';

// Otobüs bileşeni yalnızca giriş / kayıt / admin giriş sayfalarında, ayrı bir parça olarak yüklenir
const LoginBus = lazy(() => import('./LoginBus'));

const pad = (n) => String(Math.round(n)).padStart(4, '0');

/**
 * Giriş, kayıt ve admin giriş sayfalarının ortak yerleşimi.
 * Masaüstü (>= 1024px): solda form sütunu, sağda büyük otobüs.
 * Mobil ve tablet: üstte otobüs, altında form.
 */
export default function AuthStage({ titleId, eyebrow, title, note, children }) {
  const coordRef = useRef(null);

  // Köşedeki fare koordinatı: React yeniden çizimi olmadan doğrudan yazılır
  const handlePointer = useCallback((x, y) => {
    if (coordRef.current) coordRef.current.textContent = `X ${pad(x)}  Y ${pad(y)}`;
  }, []);

  return (
    // Dış kutu tam ekran genişliğinde kırpar: su halkaları 1200px'lik içerik kutusunun
    // kenarında düz bir çizgiyle kesilmesin (yalnızca ekran kenarında, orada da sönmüş olur)
    <div className="sf-login-clip">
    <div className="sf-login">
      <section className="sf-login__side" aria-labelledby={titleId}>
        <p className="sf-login__brand" aria-hidden="true">Seatify</p>

        <div className="sf-login__form">
          <header className="sf-login__head">
            <p className="sf-eyebrow">{eyebrow}</p>
            <h1 id={titleId} className="sf-display">{title}</h1>
            {note && <p className="sf-note sf-login__note">{note}</p>}
          </header>
          {children}
        </div>

        <p className="sf-login__corner sf-login__corner--bl" aria-hidden="true">Intercity coach / Live seat map</p>
      </section>

      <div className="sf-login__visual">
        {/* Köşe detayları (süs): şehir plaka kodları ve fare koordinatı */}
        <ul className="sf-login__corner sf-login__corner--tr sf-login__plates" aria-hidden="true">
          <li><b>34</b> İST</li>
          <li><b>06</b> ANK</li>
          <li><b>35</b> İZM</li>
          <li><b>16</b> BUR</li>
          <li><b>07</b> ANT</li>
        </ul>
        <Suspense fallback={null}>
          <LoginBus onPointer={handlePointer} />
        </Suspense>
        <p className="sf-login__corner sf-login__corner--br sf-login__coords" aria-hidden="true" ref={coordRef}>
          X 0000  Y 0000
        </p>
      </div>
    </div>
    </div>
  );
}
