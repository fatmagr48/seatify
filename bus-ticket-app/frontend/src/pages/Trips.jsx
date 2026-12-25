import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { cityLabel, formatPrice } from '../utils/messages';

const TICKET_PRICE = 500;

function TripRow({ trip }) {
  const date = new Date(trip.date);
  const timeStr = date.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  const dateStr = date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'short' });

  return (
    <li className="sf-trip">
      <Link to={`/trips/${trip.id}`} className="sf-trip__link">
        <span className="sf-trip__id">#{String(trip.id).padStart(2, '0')}</span>
        <span className="sf-trip__route">
          {cityLabel(trip.origin)}
          <span className="sf-trip__arrow" aria-label="ile">→</span>
          {cityLabel(trip.destination)}
        </span>
        <span>
          <span className="sf-label">Kalkış</span>
          <span className="sf-trip__value">{timeStr} · {dateStr}</span>
        </span>
        <span>
          <span className="sf-label">Ücret</span>
          <span className="sf-trip__value">{formatPrice(TICKET_PRICE)}</span>
        </span>
        <span className="sf-trip__cta">
          <span>Koltuk seç</span>
          <span aria-hidden="true">→</span>
        </span>
      </Link>
    </li>
  );
}

export default function Trips() {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [searchParams, setSearchParams] = useState({ origin: '', destination: '', date: '' });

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
    setSearchParams({ origin: '', destination: '', date: '' });
    fetchTrips();
  };

  const isFiltered = Boolean(searchParams.origin || searchParams.destination || searchParams.date);

  return (
    <div className="sf-page">
      <header className="sf-page__head">
        <p className="sf-eyebrow">Sefer arama</p>
        <h1 className="sf-title">Nereye<br /><em>gidiyoruz?</em></h1>
      </header>

      <form className="sf-search" onSubmit={handleSearch} aria-label="Sefer arama">
        <div className="sf-stack">
          <label className="sf-label" htmlFor="search-origin">Kalkış</label>
          <span className="sf-select">
            <select
              id="search-origin"
              className="sf-input"
              value={searchParams.origin}
              onChange={(e) => setSearchParams({ ...searchParams, origin: e.target.value })}
            >
              <option value="">Tüm şehirler</option>
              {cities.map(c => <option key={c} value={c}>{cityLabel(c)}</option>)}
            </select>
          </span>
        </div>

        <button
          type="button"
          className="sf-icon-button"
          onClick={swapCities}
          aria-label="Kalkış ve varışı yer değiştir"
          title="Yer değiştir"
        >
          <span aria-hidden="true">⇄</span>
        </button>

        <div className="sf-stack">
          <label className="sf-label" htmlFor="search-destination">Varış</label>
          <span className="sf-select">
            <select
              id="search-destination"
              className="sf-input"
              value={searchParams.destination}
              onChange={(e) => setSearchParams({ ...searchParams, destination: e.target.value })}
            >
              <option value="">Tüm şehirler</option>
              {cities.map(c => <option key={c} value={c}>{cityLabel(c)}</option>)}
            </select>
          </span>
        </div>

        <div className="sf-stack">
          <label className="sf-label" htmlFor="search-date">Tarih</label>
          <input
            id="search-date"
            type="date"
            className="sf-input"
            value={searchParams.date}
            onChange={(e) => setSearchParams({ ...searchParams, date: e.target.value })}
          />
        </div>

        <button type="submit" className="sf-button">
          <span>Ara</span>
          <span className="sf-button__arrow" aria-hidden="true">→</span>
        </button>
      </form>

      <section aria-labelledby="results-title" aria-busy={loading}>
        <div className="sf-results-head">
          <h2 id="results-title" className="sf-h2" style={{ marginBottom: 0 }}>Seferler</h2>
          {!loading && !loadError && (
            <p className="sf-label" role="status">
              {trips.length} sefer {isFiltered ? 'bulundu' : 'listeleniyor'}
            </p>
          )}
        </div>

        {loading ? (
          <div className="sf-loading" role="status">
            <span className="sf-busy" aria-hidden="true" />
            <span>Seferler yükleniyor</span>
          </div>
        ) : loadError ? (
          <div className="sf-empty" role="alert">
            <h3 className="sf-empty__title">Seferler alınamadı.</h3>
            <p>Sunucuya ulaşılamadı. Bağlantını kontrol edip tekrar dene.</p>
            <button type="button" className="sf-button sf-button--ghost" onClick={() => fetchTrips(searchParams)}>
              <span>Tekrar dene</span>
              <span className="sf-button__arrow" aria-hidden="true">→</span>
            </button>
          </div>
        ) : trips.length === 0 ? (
          <div className="sf-empty">
            <h3 className="sf-empty__title">Bu aramaya uygun sefer yok.</h3>
            <p>Başka bir tarih ya da şehir dene veya bütün seferleri listele.</p>
            <button type="button" className="sf-link" onClick={showAll}>Tüm seferleri göster</button>
          </div>
        ) : (
          <>
            <ul className="sf-trips">
              {trips.map(trip => <TripRow key={trip.id} trip={trip} />)}
            </ul>
            {isFiltered && (
              <p style={{ marginTop: '1.5rem' }}>
                <button type="button" className="sf-link" onClick={showAll}>Tüm seferleri göster</button>
              </p>
            )}
          </>
        )}
      </section>
    </div>
  );
}
