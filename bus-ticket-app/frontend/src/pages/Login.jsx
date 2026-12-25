import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { toMessage } from '../utils/messages';
import { Alert, Button, Input, TextLink } from '../components/ui';
import AuthStage from '../components/AuthStage';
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
    <AuthStage titleId="login-title" eyebrow="Passenger account" title="Welcome back.">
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

      <ul className="sf-login__links">
        <li><span>No account yet</span><TextLink to="/register">Create an account</TextLink></li>
        <li><span>Admin</span><TextLink to="/admin-login">Admin sign in</TextLink></li>
      </ul>
    </AuthStage>
  );
}
