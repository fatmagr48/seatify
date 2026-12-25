import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

const MENU_ID = 'sf-site-menu';

export default function SiteHeader() {
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const buttonRef = useRef(null);
  const menuRef = useRef(null);

  // Oturum bilgisi eski Navbar ile aynı yerden okunuyor
  const token = localStorage.getItem('token');
  const isAdmin = localStorage.getItem('is_admin') === 'true';

  // Çıkış: eski Navbar.jsx ile aynı mantık
  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('is_admin');
    setOpen(false);
    navigate('/');
  };

  const links = token
    ? [
        { to: '/trips', label: 'Seferler' },
        ...(isAdmin ? [{ to: '/admin', label: 'Yönetim' }] : []),
      ]
    : [
        { to: '/login', label: 'Giriş yap' },
        { to: '/register', label: 'Hesap oluştur' },
        { to: '/admin-login', label: 'Yönetici girişi' },
      ];

  // Menü açıkken: arka plan kaymasın, Esc kapatsın, Tab menü içinde dönsün
  useEffect(() => {
    if (!open) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusables = () => [
      buttonRef.current,
      ...menuRef.current.querySelectorAll('a[href], button:not([disabled])'),
    ];
    focusables()[1]?.focus();

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
        return;
      }
      if (e.key !== 'Tab') return;
      // Odak menü butonu + menü bağlantıları arasında döngüde kalsın
      e.preventDefault();
      const items = focusables();
      const current = items.indexOf(document.activeElement);
      const step = e.shiftKey ? -1 : 1;
      const next = current === -1 ? 0 : (current + step + items.length) % items.length;
      items[next].focus();
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const home = token ? (isAdmin ? '/admin' : '/trips') : '/';

  return (
    <>
      <a className="sf-skip-link" href="#sf-main">İçeriğe geç</a>

      <header className={`sf-header${open ? ' is-menu-open' : ''}`}>
        <button
          ref={buttonRef}
          type="button"
          className="sf-menu-button"
          aria-expanded={open}
          aria-controls={MENU_ID}
          onClick={() => setOpen((v) => !v)}
        >
          <span className="sf-menu-button__lines" aria-hidden="true" />
          <span className="sf-menu-button__label">{open ? 'Kapat' : 'Menü'}</span>
        </button>

        <Link to={home} className="sf-wordmark" aria-label="Seatify ana sayfa">
          SEATIFY
        </Link>

        <div className="sf-header__meta">
          {token ? (
            <span className="sf-header__meta-text">{isAdmin ? 'Yönetici' : 'Yolcu'}</span>
          ) : (
            location.pathname !== '/login' && <Link to="/login">Giriş</Link>
          )}
        </div>
      </header>

      <nav
        id={MENU_ID}
        ref={menuRef}
        className="sf-menu"
        aria-label="Ana menü"
        hidden={!open}
      >
        <ul className="sf-menu__list">
          {links.map((link, i) => (
            <li className="sf-menu__item" key={link.to}>
              <Link
                to={link.to}
                className="sf-menu__link"
                aria-current={location.pathname === link.to ? 'page' : undefined}
                onClick={() => setOpen(false)}
              >
                <span className="sf-menu__index" aria-hidden="true">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="sf-menu__text">{link.label}</span>
              </Link>
            </li>
          ))}
          {token && (
            <li className="sf-menu__item">
              <button type="button" className="sf-menu__link" onClick={handleLogout}>
                <span className="sf-menu__index" aria-hidden="true">
                  {String(links.length + 1).padStart(2, '0')}
                </span>
                <span className="sf-menu__text">Çıkış yap</span>
              </button>
            </li>
          )}
        </ul>

        <dl className="sf-info sf-menu__foot">
          <div className="sf-info__row">
            <dt>Oturum</dt>
            <dd>{token ? (isAdmin ? 'Yönetici' : 'Yolcu') : 'Giriş yapılmadı'}</dd>
          </div>
          <div className="sf-info__row">
            <dt>Koltuk düzeni</dt>
            <dd>2+1, 14 sıra</dd>
          </div>
        </dl>
      </nav>
    </>
  );
}
