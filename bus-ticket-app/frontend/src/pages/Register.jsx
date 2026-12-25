import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { toMessage } from '../utils/messages';
import { Alert, Button, Input, TextLink } from '../components/ui';
import '../styles/pages/auth.css';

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
      setError(toMessage(err.response?.data?.detail, 'Registration failed. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const hasError = Boolean(error);
  const errorProps = {
    'aria-invalid': hasError || undefined,
    'aria-describedby': hasError ? 'register-error' : undefined,
  };

  return (
    <div className="sf-auth">
      <section className="sf-auth__intro" aria-labelledby="register-title">
        <p className="sf-eyebrow">New passenger</p>
        <h1 id="register-title" className="sf-display">
          Create an<br /><em>account.</em>
        </h1>
        <p className="sf-auth__lede">
          An email address and a password is all it takes. You&apos;ll sign in right after.
        </p>
        <dl className="sf-info">
          <div className="sf-info__row">
            <dt>Have an account</dt>
            <dd><TextLink to="/login">Sign in</TextLink></dd>
          </div>
          <div className="sf-info__row">
            <dt>Admin</dt>
            <dd><TextLink to="/admin-login">Admin sign in</TextLink></dd>
          </div>
        </dl>
      </section>

      <section className="sf-auth__panel" aria-label="Create account form">
        {hasError && <Alert id="register-error">{error}</Alert>}

        <form className="sf-form" onSubmit={handleRegister} aria-busy={loading}>
          <Input
            id="register-email"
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
            id="register-password"
            label="Password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            {...errorProps}
          />

          <div className="sf-auth__actions">
            <Button type="submit" block disabled={loading} busy={loading}>
              {loading ? 'Creating account' : 'Create account'}
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
