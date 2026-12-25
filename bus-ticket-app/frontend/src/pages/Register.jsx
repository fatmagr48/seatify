import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { toMessage } from '../utils/messages';

export default function Register() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await api.post('/register', { email, password });
      navigate('/login');
    } catch (err) {
      console.error('Registration error details:', err.response?.data || err);
      setError(toMessage(err.response?.data?.detail, 'Hesap oluşturulamadı. Lütfen tekrar dene.'));
    } finally {
      setLoading(false);
    }
  };

  const hasError = Boolean(error);

  return (
    <div className="sf-auth">
      <section className="sf-auth__intro" aria-labelledby="register-title">
        <p className="sf-eyebrow">Yeni yolcu</p>
        <h1 id="register-title" className="sf-display">
          Hesap<br /><em>oluştur.</em>
        </h1>
        <p className="sf-auth__lede">
          Bir e-posta ve şifre yeterli. Hesabını oluşturduktan sonra giriş sayfasına yönlendirilirsin.
        </p>
        <dl className="sf-info">
          <div className="sf-info__row">
            <dt>Hesabın var mı</dt>
            <dd><Link to="/login" className="sf-link">Giriş yap</Link></dd>
          </div>
          <div className="sf-info__row">
            <dt>Yönetici</dt>
            <dd><Link to="/admin-login" className="sf-link">Yönetici girişi</Link></dd>
          </div>
        </dl>
      </section>

      <section className="sf-auth__panel" aria-label="Kayıt formu">
        {hasError && (
          <div className="sf-alert" role="alert" id="register-error">
            <span className="sf-alert__label">Hata</span>
            <p>{error}</p>
          </div>
        )}

        <form className="sf-form" onSubmit={handleRegister} aria-busy={loading}>
          <div className="sf-field">
            <label htmlFor="register-email">E-posta</label>
            <input
              id="register-email"
              className="sf-input"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="ad@ornek.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={hasError || undefined}
              aria-describedby={hasError ? 'register-error' : undefined}
              required
            />
          </div>
          <div className="sf-field">
            <label htmlFor="register-password">Şifre</label>
            <input
              id="register-password"
              className="sf-input"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={hasError || undefined}
              aria-describedby={hasError ? 'register-error' : undefined}
              required
            />
          </div>

          <div className="sf-auth__actions">
            <button type="submit" className="sf-button" disabled={loading}>
              <span>{loading ? 'Hesap oluşturuluyor' : 'Hesap oluştur'}</span>
              {loading
                ? <span className="sf-busy" aria-hidden="true" />
                : <span className="sf-button__arrow" aria-hidden="true">→</span>}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
