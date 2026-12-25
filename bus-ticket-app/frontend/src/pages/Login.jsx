import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { toMessage } from '../utils/messages';
import { Alert, Button, Input, TextLink } from '../components/ui';
import '../styles/pages/auth.css';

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
    <div className="sf-auth">
      <section className="sf-auth__intro" aria-labelledby="login-title">
        <p className="sf-eyebrow">Passenger account</p>
        <h1 id="login-title" className="sf-display">
          Welcome<br /><em>back.</em>
        </h1>
        <p className="sf-auth__lede">
          Sign in to your Seatify account. Find a trip and pick your seat on a live map.
        </p>
        <dl className="sf-info">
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

      <section className="sf-auth__panel" aria-label="Sign in form">
        {hasError && <Alert id="login-error">{error}</Alert>}

        <form className="sf-form" onSubmit={handleLogin} aria-busy={loading}>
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

          <div className="sf-auth__actions">
            <Button type="submit" block disabled={loading} busy={loading}>
              {loading ? 'Signing in' : 'Sign in'}
            </Button>
            <p className="sf-note">You&apos;ll go straight to your trips after signing in.</p>
          </div>
        </form>
      </section>
    </div>
  );
}
