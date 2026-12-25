import { lazy, Suspense, useCallback, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { toMessage } from '../utils/messages';
import { Alert, Button, Input, TextLink } from '../components/ui';

// Otobüs bileşeni yalnızca bu sayfada, ayrı bir parça (chunk) olarak yüklenir
const LoginBus = lazy(() => import('../components/LoginBus'));
import '../styles/pages/auth.css';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const coordRef = useRef(null);

  // Köşedeki fare koordinatı: React yeniden çizimi olmadan doğrudan yazılır
  const handlePointer = useCallback((x, y) => {
    if (coordRef.current) {
      const pad = (n) => String(Math.round(n)).padStart(4, '0');
      coordRef.current.textContent = `X ${pad(x)}  Y ${pad(y)}`;
    }
  }, []);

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
      setError(toMessage(err.response?.data?.detail, 'Login failed. Please check your credentials.'));
    } finally {
      setLoading(false);
    }
  };

  const hasError = Boolean(error);
  const errorProps = {
    'aria-invalid': hasError || undefined,
    'aria-describedby': hasError ? 'login-error' : undefined,
  };

  return (
    <div className="sf-login">
      {/* Köşe detayları (süs): şehir plaka kodları ve fare koordinatı */}
      <p className="sf-login__corner sf-login__corner--tl" aria-hidden="true">Seatify / Sign in</p>
      <ul className="sf-login__corner sf-login__corner--tr sf-login__plates" aria-hidden="true">
        <li><b>34</b> İST</li>
        <li><b>06</b> ANK</li>
        <li><b>35</b> İZM</li>
        <li><b>16</b> BUR</li>
        <li><b>07</b> ANT</li>
      </ul>
      <p className="sf-login__corner sf-login__corner--bl" aria-hidden="true">Intercity coach / Live seat map</p>
      <p className="sf-login__corner sf-login__corner--br sf-login__coords" aria-hidden="true" ref={coordRef}>
        X 0000  Y 0000
      </p>

      <div className="sf-login__stage">
        <Suspense fallback={null}>
          <LoginBus onPointer={handlePointer} />
        </Suspense>

        <section className="sf-login__card" aria-labelledby="login-title">
          <header className="sf-login__head">
            <p className="sf-eyebrow">Passenger account</p>
            <h1 id="login-title" className="sf-display">Welcome back.</h1>
          </header>

          {hasError && <Alert id="login-error">{error}</Alert>}

          <form className="sf-form" onSubmit={handleLogin} aria-busy={loading} aria-label="Sign in form">
            <Input
              id="login-email"
              label="Email address"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              {...errorProps}
            />
            <Input
              id="login-password"
              label="Password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              {...errorProps}
            />

            <Button type="submit" block disabled={loading} busy={loading}>
              {loading ? 'Signing in' : 'Sign in'}
            </Button>
          </form>

          <dl className="sf-info sf-login__links">
            <div className="sf-info__row">
              <dt>No account yet</dt>
              <dd><TextLink to="/register">Create an account</TextLink></dd>
            </div>
            <div className="sf-info__row">
              <dt>Admin</dt>
              <dd><TextLink to="/admin-login">Admin sign in</TextLink></dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
}
