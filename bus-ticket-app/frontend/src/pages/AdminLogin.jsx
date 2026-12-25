import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { toMessage } from '../utils/messages';

export default function AdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/login', { email, password });
      if (!res.data.is_admin) {
        setError('Bu hesabın yönetici yetkisi yok.');
        return;
      }
      localStorage.setItem('token', res.data.access_token);
      localStorage.setItem('is_admin', 'true');
      navigate('/admin');
    } catch (err) {
      setError(toMessage(err.response?.data?.detail, 'Giriş yapılamadı.'));
    }
  };

  const hasError = Boolean(error);

  return (
    <div className="sf-auth">
      <section className="sf-auth__intro" aria-labelledby="admin-login-title">
        <p className="sf-eyebrow">Yönetim</p>
        <h1 id="admin-login-title" className="sf-display">
          Yönetici<br /><em>girişi.</em>
        </h1>
        <p className="sf-auth__lede">
          Rezervasyon kayıtları, elle koltuk ayırma ve canlı olay akışı.
        </p>
        <dl className="sf-info">
          <div className="sf-info__row">
            <dt>Yolcu musun</dt>
            <dd><Link to="/login" className="sf-link">Yolcu girişi</Link></dd>
          </div>
        </dl>
      </section>

      <section className="sf-auth__panel" aria-label="Yönetici giriş formu">
        {hasError && (
          <div className="sf-alert" role="alert" id="admin-login-error">
            <span className="sf-alert__label">Hata</span>
            <p>{error}</p>
          </div>
        )}

        <form className="sf-form" onSubmit={handleLogin}>
          <div className="sf-field">
            <label htmlFor="admin-email">E-posta</label>
            <input
              id="admin-email"
              className="sf-input"
              type="email"
              autoComplete="username"
              inputMode="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={hasError || undefined}
              aria-describedby={hasError ? 'admin-login-error' : undefined}
              required
            />
          </div>
          <div className="sf-field">
            <label htmlFor="admin-password">Şifre</label>
            <input
              id="admin-password"
              className="sf-input"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={hasError || undefined}
              aria-describedby={hasError ? 'admin-login-error' : undefined}
              required
            />
          </div>

          <div className="sf-auth__actions">
            <button type="submit" className="sf-button">
              <span>Yönetici olarak giriş yap</span>
              <span className="sf-button__arrow" aria-hidden="true">→</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
