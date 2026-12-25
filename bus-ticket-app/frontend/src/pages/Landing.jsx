import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import api from '../services/api';
import { TextLink } from '../components/ui';
import { cityLabel } from '../utils/messages';
import { buildJourney } from './landing/journeyMotion';
import { SCENES } from './landing/scenes';
import { Clouds, Hills, Land, LandingBus, Sky } from './landing/JourneyArt';
import '../styles/pages/landing.css';

/*
 * Tanıtım sayfası: kaydırdıkça akan tek bir yolculuk.
 *
 * Hareketli mod: bütün çizimler tek bir yapışkan (sticky) sahnede durur, sahne metinleri
 * normal akışta onun üstünden kayar. Kaydırma konumu GSAP zaman çizelgesini ileri/geri sarar.
 * Sabit mod (prefers-reduced-motion): her sahne kendi sabit çizimiyle alt alta görünür.
 */
const REDUCE_QUERY = '(prefers-reduced-motion: reduce)';

function useReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia(REDUCE_QUERY).matches);
  useEffect(() => {
    const mq = window.matchMedia(REDUCE_QUERY);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

/** Tabelalar için sistemdeki gerçek şehirler (mevcut GET /trips, giriş gerekmez) */
function useCities() {
  const [cities, setCities] = useState([]);
  useEffect(() => {
    let alive = true;
    api.get('/trips')
      .then((res) => {
        if (!alive || !Array.isArray(res.data)) return;
        const seen = [];
        res.data.forEach((t) => [t.origin, t.destination].forEach((c) => {
          if (c && !seen.includes(c)) seen.push(c);
        }));
        setCities(seen.slice(0, 6));
      })
      .catch(() => { /* tabelasız devam: şehir uydurulmaz */ });
    return () => { alive = false; };
  }, []);
  return cities;
}

const joinCities = (list) => (list.length < 2
  ? list.join('')
  : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`);

function DepartCopy() {
  return (
    <div className="sf-scene__copy sf-scene__copy--center">
      <p className="sf-eyebrow">Seatify</p>
      <h1 id="journey-title" className="sf-scene__title">Your seat, your journey.</h1>
      <p className="sf-scene__text">Scroll to set off, or find a trip right away.</p>
    </div>
  );
}

function RoadCopy({ cities }) {
  const names = cities.map(cityLabel);
  return (
    <div className="sf-scene__copy">
      <p className="sf-eyebrow">On the road</p>
      <h2 className="sf-scene__title">Real routes, real seats.</h2>
      <p className="sf-scene__text">
        {names.length > 1
          ? `Trips between ${joinCities(names)}.`
          : 'Pick a route and a day, then choose your seat.'}
      </p>
    </div>
  );
}

export default function Landing() {
  const reduced = useReducedMotion();
  const cities = useCities();
  const rootRef = useRef(null);

  // Hareketli mod: zaman çizelgesini kur; sayfadan çıkınca her şeyi geri al
  useLayoutEffect(() => {
    if (reduced || !rootRef.current) return undefined;
    return buildJourney(rootRef.current, SCENES);
  }, [reduced, cities.length]);

  if (reduced) {
    return (
      <div className="sf-journey" data-mode="static" aria-labelledby="journey-title">
        <section className="sf-scene" data-scene="depart">
          <DepartCopy />
          <div className="sf-art sf-art--depart" aria-hidden="true">
            <Sky tone="blue" />
            <Clouds />
            <Hills />
            <LandingBus />
          </div>
        </section>
        <section className="sf-scene" data-scene="road">
          <RoadCopy cities={cities} />
          <div className="sf-art sf-art--road" aria-hidden="true">
            <Sky tone="mint" />
            <Land cities={cities} />
            <LandingBus />
          </div>
        </section>
        <Foot />
      </div>
    );
  }

  return (
    <div className="sf-journey" data-mode="motion" ref={rootRef} aria-labelledby="journey-title">
      <div className="sf-stage" aria-hidden="true">
        <Sky tone="all" />
        <Clouds />
        <Land cities={cities} />
        <Hills />
        <LandingBus />
      </div>
      <div className="sf-scenes">
        {SCENES.map(({ id, vh }) => (
          <section key={id} className="sf-scene" data-scene={id} style={{ '--scene-h': `${vh}vh` }}>
            {id === 'depart' ? <DepartCopy /> : <RoadCopy cities={cities} />}
          </section>
        ))}
      </div>
      <Foot />
    </div>
  );
}

function Foot() {
  return (
    <p className="sf-landing__foot">
      New here? <TextLink to="/register">Create an account</TextLink>
      <span aria-hidden="true">·</span>
      <TextLink to="/admin-login">Admin sign in</TextLink>
    </p>
  );
}
