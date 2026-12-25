import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { Button, Input, Select, TextLink, SwapIcon, CheckIcon } from '../components/ui';
import { attachSquareFill } from '../components/squareFill';
import { BUS_IMAGE_SMALL } from '../components/busImage';
import {
  cityLabel, formatDay, formatInputDate, formatPrice, formatTime, plural, todayInputValue,
} from '../utils/messages';
import '../styles/pages/trips.css';

const TICKET_PRICE = 500;
const EMPTY_SEARCH = { origin: '', destination: '', date: '' };

// Günün bölümleri (yerel saate göre): sabah 05-12, öğleden sonra 12-17, akşam 17-05
const PARTS = [
  { id: 'all', label: 'All times' },
  { id: 'morning', label: 'Morning', word: 'morning' },
  { id: 'afternoon', label: 'Afternoon', word: 'afternoon' },
  { id: 'evening', label: 'Evening', word: 'evening' },
];
function partOfDay(date) {
  const h = new Date(date).getHours();
  if (h >= 5 && h < 12) return 'morning';
  if (h >= 12 && h < 17) return 'afternoon';
  return 'evening';
}

const SORTS = [
  { id: 'time', label: 'Time' },
  { id: 'price', label: 'Price' },
];

function TripRow({ trip }) {
  const linkRef = useRef(null);
  useEffect(() => attachSquareFill(linkRef.current), []);

  const route = `${cityLabel(trip.origin)} to ${cityLabel(trip.destination)}`;
  const time = formatTime(trip.date);
  const day = formatDay(trip.date);
  const price = formatPrice(TICKET_PRICE);

  return (
    <li className="sf-trip">
      <Link
        ref={linkRef}
        to={`/trips/${trip.id}`}
        className="sf-trip__link"
        aria-label={`${time}, ${route}, ${day}, ${price}. Select seat`}
      >
        <span className="sf-trip__time">{time}</span>
        <span className="sf-trip__route">
          {cityLabel(trip.origin)}
          <span className="sf-trip__route-arrow" aria-hidden="true">→</span>
          {cityLabel(trip.destination)}
        </span>
        <span className="sf-trip__day">{day}</span>
        <span className="sf-trip__price">{price}</span>
        <span className="sf-trip__cta">
          Select seat
          <span className="sf-trip__go" aria-hidden="true">→</span>
        </span>
      </Link>
    </li>
  );
}

// Seçenek düğmeleri: aktif olan açık mavi + onay işareti + kalın yazı (yalnızca renk değil)
function Choice({ label, options, value, onChange }) {
  return (
    <div className="sf-choice" role="group" aria-label={label}>
      <span className="sf-label" aria-hidden="true">{label}</span>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          className="sf-chip"
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
        >
          {value === o.id && <CheckIcon width={12} height={12} />}
          {o.label}
        </button>
      ))}
    </div>
  );
}

function EmptyState({ title, text, action }) {
  return (
    <div className="sf-empty sf-empty--bus">
      <img className="sf-empty__bus" src={BUS_IMAGE_SMALL.src} alt="" width="120" height="91" />
      <div>
        <h3 className="sf-empty__title">{title}</h3>
        {text && <p>{text}</p>}
        {action}
      </div>
    </div>
  );
}

// "3 trips found from İstanbul to Ankara on 25 December" (uygulanan aramaya göre)
function resultSummary(count, applied, part) {
  const { origin, destination, date } = applied;
  let route = '';
  if (origin && destination) route = ` from ${cityLabel(origin)} to ${cityLabel(destination)}`;
  else if (origin) route = ` from ${cityLabel(origin)}`;
  else if (destination) route = ` to ${cityLabel(destination)}`;

  let when = ' across all dates';
  if (date) when = date === todayInputValue() ? ' today' : ` on ${formatInputDate(date)}`;

  const noun = part?.word ? `${part.word} trip` : 'trip';
  return `${plural(count, noun)} found${route}${when}`;
}

export default function Trips() {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [searchParams, setSearchParams] = useState(EMPTY_SEARCH);
  // Sonuç cümlesi formda yazılana değil, en son GÖNDERİLEN aramaya göre yazılır
  const [applied, setApplied] = useState(EMPTY_SEARCH);
  // Yalnızca tarayıcıda: sıralama ve günün bölümü filtresi
  const [sortBy, setSortBy] = useState('time');
  const [part, setPart] = useState('all');

  const cities = ["Istanbul", "Ankara", "Izmir", "Bursa", "Antalya", "Adana", "Konya", "Kütahya"];

  const fetchTrips = async (params = {}) => {
    setLoading(true);
    setLoadError(false);
    try {
      const query = new URLSearchParams();
      if (params.origin) query.append('origin', params.origin);
      if (params.destination) query.append('destination', params.destination);
      if (params.date) query.append('date', params.date);

      const url = query.toString() ? `/trips/search?${query.toString()}` : '/trips';
      const res = await api.get(url);
      setTrips(res.data);
    } catch (err) {
      console.error(err);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrips();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    setApplied(searchParams);
    fetchTrips(searchParams);
  };

  const swapCities = () => {
    setSearchParams(prev => ({
      ...prev,
      origin: prev.destination,
      destination: prev.origin
    }));
  };

  const showAll = () => {
    setSearchParams(EMPTY_SEARCH);
    setApplied(EMPTY_SEARCH);
    setPart('all');
    fetchTrips();
  };

  // Fiyat API'de yok (tüm biletler aynı fiyat); fiyata göre sıralamada eşitlikte saat sırası korunur
  const shown = useMemo(() => {
    const byTime = (a, b) => new Date(a.date) - new Date(b.date);
    const priceOf = () => TICKET_PRICE;
    return trips
      .filter((t) => part === 'all' || partOfDay(t.date) === part)
      .sort((a, b) => (sortBy === 'price' ? priceOf(a) - priceOf(b) || byTime(a, b) : byTime(a, b)));
  }, [trips, sortBy, part]);

  const activePart = PARTS.find((p) => p.id === part);

  const cityOptions = (
    <>
      <option value="">Any city</option>
      {cities.map(c => <option key={c} value={c}>{cityLabel(c)}</option>)}
    </>
  );

  let results;
  if (loading) {
    results = (
      <ul className="sf-trips" aria-label="Loading trips">
        {[0, 1, 2, 3].map(i => (
          <li key={i} className="sf-trip sf-trip--skeleton" aria-hidden="true">
            <span /><span /><span /><span /><span />
          </li>
        ))}
      </ul>
    );
  } else if (loadError) {
    results = (
      <div className="sf-empty" role="alert">
        <h3 className="sf-empty__title">Couldn&apos;t load trips.</h3>
        <p>The server didn&apos;t respond. Check your connection and try again.</p>
        <Button variant="ghost" onClick={() => fetchTrips(applied)}>Try again</Button>
      </div>
    );
  } else if (trips.length === 0) {
    results = applied.date ? (
      <EmptyState
        title="No trips on this date."
        text="Try another day, or see every trip."
        action={<Button variant="ghost" onClick={showAll}>Show all trips</Button>}
      />
    ) : (
      <EmptyState
        title="No trips match this search."
        text="Try another city, or see every trip."
        action={<Button variant="ghost" onClick={showAll}>Show all trips</Button>}
      />
    );
  } else if (shown.length === 0) {
    results = (
      <EmptyState
        title={`No ${activePart.word} trips here.`}
        text="Try another time of day."
        action={<Button variant="ghost" onClick={() => setPart('all')}>Show all times</Button>}
      />
    );
  } else {
    results = (
      <ul className="sf-trips">
        <li className="sf-trips__head" aria-hidden="true">
          <span className="sf-label">Departure</span>
          <span className="sf-label">Route</span>
          <span className="sf-label">Date</span>
          <span className="sf-label is-end">Price</span>
          <span />
        </li>
        {shown.map((trip) => <TripRow key={trip.id} trip={trip} />)}
      </ul>
    );
  }

  return (
    <div className="sf-page">
      {/* Arama bandı: açık mavi düz zemin, sağ altta küçük otobüs */}
      <section className="sf-search-band" aria-labelledby="search-title">
        <header className="sf-search-band__head">
          <p className="sf-eyebrow">Trip search</p>
          <h1 id="search-title" className="sf-title">Where to <em>next?</em></h1>
        </header>

        <form className="sf-search" onSubmit={handleSearch} aria-label="Search trips">
          <Select
            id="search-origin"
            label="Origin"
            size="lg"
            value={searchParams.origin}
            onChange={(e) => setSearchParams({ ...searchParams, origin: e.target.value })}
          >
            {cityOptions}
          </Select>

          <button
            type="button"
            className="sf-icon-button sf-search__swap"
            onClick={swapCities}
            aria-label="Swap origin and destination"
            title="Swap origin and destination"
          >
            <SwapIcon width={22} height={22} />
          </button>

          <Select
            id="search-destination"
            label="Destination"
            size="lg"
            value={searchParams.destination}
            onChange={(e) => setSearchParams({ ...searchParams, destination: e.target.value })}
          >
            {cityOptions}
          </Select>

          <Input
            id="search-date"
            label="Travel date"
            type="date"
            size="lg"
            value={searchParams.date}
            onChange={(e) => setSearchParams({ ...searchParams, date: e.target.value })}
          />

          <Button type="submit">Search</Button>
        </form>

        <img className="sf-search-band__bus" src={BUS_IMAGE_SMALL.src} alt="" width="160" height="121" />
      </section>

      <section aria-labelledby="results-title" aria-busy={loading}>
        <div className="sf-results-head">
          <h2 id="results-title" className="sf-results-title">Available trips</h2>
          <div className="sf-results-meta">
            <p role="status">
              {loading ? 'Searching…' : loadError ? '' : resultSummary(shown.length, applied, activePart)}
            </p>
            <TextLink onClick={showAll}>Show all</TextLink>
          </div>
        </div>

        {!loading && !loadError && trips.length > 0 && (
          <div className="sf-trips__tools">
            <Choice label="Departure" options={PARTS} value={part} onChange={setPart} />
            <Choice label="Sort by" options={SORTS} value={sortBy} onChange={setSortBy} />
          </div>
        )}

        {results}
      </section>
    </div>
  );
}
