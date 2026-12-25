import { Button, TextLink } from '../components/ui';
import '../styles/pages/landing.css';

// Yönlendirmeler eski sayfayla aynı: /login, /admin-login, /register
export default function Landing() {
  return (
    <div className="sf-landing">
      <section className="sf-landing__hero" aria-labelledby="landing-title">
        <h1 id="landing-title" className="sf-landing__title sf-reveal" style={{ '--sf-i': 0 }}>
          Seatify<span className="sf-landing__dot" aria-hidden="true" />
        </h1>

        <p className="sf-landing__slogan sf-reveal" style={{ '--sf-i': 1 }}>
          Your seat, your journey.
        </p>

        <div className="sf-landing__actions sf-reveal" style={{ '--sf-i': 2 }}>
          <Button to="/login">Sign in as a passenger</Button>
          <TextLink to="/admin-login">Sign in as an admin</TextLink>
        </div>
      </section>

      <p className="sf-landing__foot sf-reveal" style={{ '--sf-i': 3 }}>
        New here?
        <TextLink to="/register">Create an account</TextLink>
      </p>
    </div>
  );
}
