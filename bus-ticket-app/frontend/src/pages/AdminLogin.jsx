import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { toMessage } from '../utils/messages';
import { Alert, Button, Input, TextLink } from '../components/ui';
import AuthStage from '../components/AuthStage';
import '../styles/pages/auth.css';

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
        setError('Unauthorized: Admin access required');
        return;
      }
      localStorage.setItem('token', res.data.access_token);
      localStorage.setItem('is_admin', 'true');
      navigate('/admin');
    } catch (err) {
      setError(toMessage(err.response?.data?.detail, 'Login failed'));
    }
  };

  const hasError = Boolean(error);
  const errorProps = {
    'aria-invalid': hasError || undefined,
    'aria-describedby': hasError ? 'admin-login-error' : undefined,
  };

  return (
    <AuthStage
      titleId="admin-login-title"
      eyebrow="Admin"
      title="Admin portal."
      note="Sign in to manage the Seatify network: bookings, manual reservations and the live event feed."
    >
      {hasError && <Alert id="admin-login-error">{error}</Alert>}

      <form className="sf-form" onSubmit={handleLogin}>
        <Input
          id="admin-email"
          label="Admin email"
          type="email"
          autoComplete="username"
          inputMode="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          {...errorProps}
        />
        <Input
          id="admin-password"
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          {...errorProps}
        />

        <Button type="submit" block>Sign in as admin</Button>
      </form>

      <ul className="sf-login__links">
        <li><span>Passenger</span><TextLink to="/login">Passenger sign in</TextLink></li>
      </ul>
    </AuthStage>
  );
}
