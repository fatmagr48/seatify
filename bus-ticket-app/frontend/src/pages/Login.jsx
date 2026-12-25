import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { toMessage } from '../utils/messages';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/login', { email, password });
      localStorage.setItem('token', res.data.access_token);
      localStorage.setItem('is_admin', res.data.is_admin ? 'true' : 'false');
      navigate(res.data.is_admin ? '/admin' : '/trips');
    } catch (err) {
      console.error('Login error details:', err.response?.data || err);
      setError(toMessage(err.response?.data?.detail, 'Giriş yapılamadı. Bilgilerini kontrol edip tekrar dene.'));
    } finally {
      setLoading(false);
    }
  };

  const hasError = Boolean(error);

  return (
    <div className="sf-auth">
      <section className="sf-auth__intro" aria-labelledby="login-title">
        <p className="sf-eyebrow">Yolcu hesabı</p>
        <h1 id="login-title" className="sf-display">
          Giriş<br /><em>yap.</em>
        </h1>
        <p className="sf-auth__lede">
          Seferini ara, koltuğunu haritadan seç. Koltuklar başkaları aldıkça canlı olarak güncellenir.
        </p>
        <dl className="sf-info">
          <div className="sf-info__row">
            <dt>Hesabın yok mu</dt>
            <dd><Link to="/register" className="sf-link">Hesap oluştur</Link></dd>
          </div>
          <div className="sf-info__row">
            <dt>Yönetici</dt>
            <dd><Link to="/admin-login" className="sf-link">Yönetici girişi</Link></dd>
          </div>
        </dl>
      </section>

      <section className="sf-auth__panel" aria-label="Giriş formu">
        {hasError && (
          <div className="sf-alert" role="alert" id="login-error">
            <span className="sf-alert__label">Hata</span>
            <p>{error}</p>
          </div>
        )}

        <form className="sf-form" onSubmit={handleLogin} aria-busy={loading}>
          <div className="sf-field">
            <label htmlFor="login-email">E-posta</label>
            <input
              id="login-email"
              className="sf-input"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="ad@ornek.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={hasError || undefined}
              aria-describedby={hasError ? 'login-error' : undefined}
              required
            />
          </div>
          <div className="sf-field">
            <label htmlFor="login-password">Şifre</label>
            <input
              id="login-password"
              className="sf-input"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={hasError || undefined}
              aria-describedby={hasError ? 'login-error' : undefined}
              required
            />
          </div>

          <div className="sf-auth__actions">
            <button type="submit" className="sf-button" disabled={loading}>
              <span>{loading ? 'Giriş yapılıyor' : 'Giriş yap'}</span>
              {loading
                ? <span className="sf-busy" aria-hidden="true" />
                : <span className="sf-button__arrow" aria-hidden="true">→</span>}
            </button>
            <p className="sf-auth__note">
              Giriş yaptığında seferler sayfasına yönlendirilirsin.
            </p>
          </div>
        </form>
      </section>
    </div>
  );
}
