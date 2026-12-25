import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { Button, Input, Select, TextLink, SwapIcon } from '../components/ui';
import {
  cityLabel, formatDay, formatInputDate, formatPrice, formatTime, plural, todayInputValue,
} from '../utils/messages';
import '../styles/pages/trips.css';

const TICKET_PRICE = 500;
const EMPTY_SEARCH = { origin: '', destination: '', date: '' };

function TripRow({ trip, index }) {
  const route = `${cityLabel(trip.origin)} to ${cityLabel(trip.destination)}`;
  const time = formatTime(trip.date);
  const day = formatDay(trip.date);
  const price = formatPrice(TICKET_PRICE);

  return (
    <li className="sf-trip">
      <Link
        to={`/trips/${trip.id}`}
        className="sf-trip__link"
        aria-label={`${route}, ${time} ${day}, ${price}. Select seat`}
      >
        <span className="sf-trip__no">{String(index + 1).padStart(2, '0')}</span>
        <span className="sf-trip__route">
          {cityLabel(trip.origin)}
          <span className="sf-trip__route-arrow">→</span>
          {cityLabel(trip.destination)}
        </span>
        <span className="sf-trip__when">
          <span className="sf-trip__time">{time}</span>
          <span className="sf-trip__day">{day}</span>
        </span>
        <span className="sf-trip__price">{price}</span>
        <span className="sf-trip__cta">
          Select seat
          <span className="sf-trip__go" aria-hidden="true">→</span>
        </span>
      </Link>
    </li>
  );
}

// "3 trips found from İstanbul to Ankara on 25 December" (uygulanan aramaya göre)
function resultSummary(count, applied) {
  const { origin, destination, date } = applied;
  let route = '';
  if (origin && destination) route = ` from ${cityLabel(origin)} to ${cityLabel(destination)}`;
  else if (origin) route = ` from ${cityLabel(origin)}`;
  else if (destination) route = ` to ${cityLabel(destination)}`;

  let when = ' across all dates';
  if (date) when = date === todayInputValue() ? ' today' : ` on ${formatInputDate(date)}`;

  return `${plural(count, 'trip')} found${route}${when}`;
}

export default function Trips() {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [searchParams, setSearchParams] = useState(EMPTY_SEARCH);
  // Sonuç cümlesi formda yazılana değil, en son GÖNDERİLEN aramaya göre yazılır
  const [applied, setApplied] = useState(EMPTY_SEARCH);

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
    fetchTrips();
  };

  const cityOptions = (
    <>
      <option value="">Any city</option>
      {cities.map(c => <option key={c} value={c}>{cityLabel(c)}</option>)}
    </>
  );

  return (
    <div className="sf-page">
      <header className="sf-page__head">
        <p className="sf-eyebrow">Trip search</p>
        <h1 className="sf-title">Where to<br /><em>next?</em></h1>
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

      <section aria-labelledby="results-title" aria-busy={loading}>
        <div className="sf-results-head">
          <h2 id="results-title" className="sf-results-title">Available trips</h2>
          <div className="sf-results-meta">
            <p role="status">
              {loading ? 'Searching…' : loadError ? '' : resultSummary(trips.length, applied)}
            </p>
            <TextLink onClick={showAll}>Show all</TextLink>
          </div>
        </div>

        {loading ? (
          <ul className="sf-trips" aria-label="Loading trips">
            {[0, 1, 2].map(i => (
              <li key={i} className="sf-trip sf-trip--skeleton" aria-hidden="true">
                <span /><span /><span /><span /><span />
              </li>
            ))}
          </ul>
        ) : loadError ? (
          <div className="sf-empty" role="alert">
            <h3 className="sf-empty__title">Couldn&apos;t load trips.</h3>
            <p>The server didn&apos;t respond. Check your connection and try again.</p>
            <Button variant="ghost" onClick={() => fetchTrips(applied)}>Try again</Button>
          </div>
        ) : trips.length === 0 ? (
          <div className="sf-empty">
            <h3 className="sf-empty__title">No trips match this search.</h3>
            <p>Try another date or city, or see every trip.</p>
            <TextLink onClick={showAll}>Show all trips</TextLink>
          </div>
        ) : (
          <ul className="sf-trips">
            <li className="sf-trips__head" aria-hidden="true">
              <span className="sf-label">No.</span>
              <span className="sf-label">Route</span>
              <span className="sf-label">Departure</span>
              <span className="sf-label is-end">Price</span>
              <span />
            </li>
            {trips.map((trip, i) => <TripRow key={trip.id} trip={trip} index={i} />)}
          </ul>
        )}
      </section>
    </div>
  );
}
