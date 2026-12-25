import { Link } from 'react-router-dom';

// Yönlendirmeler eski sayfayla aynı: /login, /admin-login, /register
export default function Landing() {
  return (
    <div className="sf-landing">
      <section className="sf-landing__hero" aria-labelledby="landing-title">
        <h1 id="landing-title" className="sf-landing__title sf-reveal" style={{ '--sf-i': 0 }}>
          Seatify<span className="sf-landing__dot" aria-hidden="true" />
        </h1>

        <p className="sf-landing__slogan sf-reveal" style={{ '--sf-i': 1 }}>
          Koltuğun senin, yolculuk senin.
        </p>

        <div className="sf-landing__actions sf-reveal" style={{ '--sf-i': 2 }}>
          <Link to="/login" className="sf-button">
            <span>Yolcu olarak giriş yap</span>
            <span className="sf-button__arrow" aria-hidden="true">→</span>
          </Link>
          <Link to="/admin-login" className="sf-link">
            Yönetici olarak giriş yap
          </Link>
        </div>
      </section>

      <p className="sf-landing__foot sf-reveal" style={{ '--sf-i': 3 }}>
        Yeni misin?
        <Link to="/register" className="sf-link">Hesap oluştur</Link>
      </p>
    </div>
  );
}
