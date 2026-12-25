import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../services/api';
import SeatGrid, { SeatLegend } from '../components/SeatGrid';
import { cityLabel, toMessage } from '../utils/messages';

const maskPhone = (phone) => {
  if (!phone || phone.length < 7) return phone;
  return `${phone.slice(0, 3)}***${phone.slice(-4)}`;
};

const maskIdentity = (id) => {
  if (!id || id.length < 5) return id;
  return `${id.slice(0, 3)}*****${id.slice(-2)}`;
};

const GENDER_LABEL = { female: 'Kadın', male: 'Erkek' };

export default function AdminDashboard() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'records';

  const setActiveTab = (tab) => {
    setSearchParams({ tab });
  };

  const [bookings, setBookings] = useState([]);
  const [trips, setTrips] = useState([]);
  const [selectedTripId, setSelectedTripId] = useState('');
  const [seats, setSeats] = useState([]);
  const [selectedSeat, setSelectedSeat] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [liveLogs, setLiveLogs] = useState([]);

  const [passengerInfo, setPassengerInfo] = useState({
    first_name: '',
    last_name: '',
    gender: 'female',
    age: '',
    phone: '',
    identity_number: ''
  });

  const fetchBookings = async () => {
    try {
      const res = await api.get('/admin/bookings');
      setBookings(res.data);
    } catch {
      setError('Rezervasyon kayıtları alınamadı.');
    }
  };

  const fetchTrips = async () => {
    try {
      const res = await api.get('/trips');
      setTrips(res.data);
    } catch {
      setError('Sefer listesi alınamadı.');
    }
  };

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await Promise.all([fetchBookings(), fetchTrips()]);
      setLoading(false);
    };
    init();

    const ws = new WebSocket('ws://localhost:8000/ws/admin');
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      setLiveLogs(prev => [{
        id: Date.now(),
        ...data,
        receivedAt: new Date().toLocaleTimeString('tr-TR')
      }, ...prev].slice(0, 50));
    };
    return () => ws.close();
  }, []);

  useEffect(() => {
    if (selectedTripId) {
      const fetchSeats = async () => {
        try {
          const res = await api.get(`/seats/${selectedTripId}`);
          setSeats(res.data);
          setSelectedSeat(null);
        } catch {
          setError('Koltuk bilgisi alınamadı.');
        }
      };
      fetchSeats();
    }
  }, [selectedTripId]);

  const handleAdminBook = async (e) => {
    e.preventDefault();
    if (!selectedSeat) return alert('Lütfen bir koltuk seç.');

    // Phone validation: 10-11 digits
    const phoneRegex = /^\d{10,11}$/;
    if (!phoneRegex.test(passengerInfo.phone)) {
      return alert('Telefon numarası 10 veya 11 haneli olmalı.');
    }

    try {
      await api.post('/book', {
        trip_id: parseInt(selectedTripId),
        seat_number: selectedSeat,
        ...passengerInfo,
        age: parseInt(passengerInfo.age)
      });
      const res = await api.get(`/seats/${selectedTripId}`);
      setSeats(res.data);
      setSelectedSeat(null);
      setPassengerInfo({ first_name: '', last_name: '', gender: 'female', age: '', phone: '', identity_number: '' });
      fetchBookings();
    } catch (err) {
      alert(toMessage(err.response?.data?.detail, 'Rezervasyon yapılamadı.'));
    }
  };

  const tabs = [
    { id: 'records', label: 'Kayıtlar' },
    { id: 'booking', label: 'Elle rezervasyon' },
  ];

  return (
    <div className="sf-page">
      <header className="sf-page__head">
        <p className="sf-eyebrow">Yönetim</p>
        <h1 className="sf-title">Kontrol<br /><em>merkezi.</em></h1>
      </header>

      <div className="sf-admin">
        <section aria-label="Yönetim araçları">
          <div className="sf-tabs" role="tablist" aria-label="Yönetim bölümleri">
            {tabs.map(t => (
              <button
                key={t.id}
                id={`tab-${t.id}`}
                type="button"
                role="tab"
                className="sf-tab"
                aria-selected={activeTab === t.id}
                aria-controls={`panel-${t.id}`}
                tabIndex={activeTab === t.id ? 0 : -1}
                onClick={() => setActiveTab(t.id)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                    e.preventDefault();
                    const next = tabs[(tabs.findIndex(x => x.id === activeTab) + 1) % tabs.length];
                    setActiveTab(next.id);
                    document.getElementById(`tab-${next.id}`)?.focus();
                  }
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          {error && (
            <div className="sf-alert" role="alert" style={{ marginBottom: '1.5rem' }}>
              <span className="sf-alert__label">Hata</span>
              <p>{error}</p>
            </div>
          )}

          {activeTab === 'records' ? (
            <div id="panel-records" role="tabpanel" aria-labelledby="tab-records">
              {loading ? (
                <div className="sf-loading" role="status">
                  <span className="sf-busy" aria-hidden="true" />
                  <span>Kayıtlar yükleniyor</span>
                </div>
              ) : bookings.length === 0 ? (
                <div className="sf-empty">
                  <h2 className="sf-empty__title">Henüz rezervasyon yok.</h2>
                  <p>Yolcular bilet aldıkça burada listelenecek.</p>
                </div>
              ) : (
                <>
                  <p className="sf-label" style={{ marginBottom: '1rem' }}>{bookings.length} kayıt</p>
                  <div className="sf-table-wrap" tabIndex={0} role="region" aria-label="Rezervasyon tablosu">
                    <table className="sf-table">
                      <thead>
                        <tr>
                          <th scope="col">Yolcu</th>
                          <th scope="col">Güzergâh</th>
                          <th scope="col">Kalkış</th>
                          <th scope="col">Koltuk</th>
                          <th scope="col">Telefon</th>
                          <th scope="col">TC kimlik</th>
                        </tr>
                      </thead>
                      <tbody>
                        {bookings.map((b) => (
                          <tr key={b.id}>
                            <td>{b.first_name}</td>
                            <td>{cityLabel(b.origin)} → {cityLabel(b.destination)}</td>
                            <td className="sf-num">{b.departure_time}</td>
                            <td className="sf-num">{b.seat_number}</td>
                            <td className="sf-num">{maskPhone(b.phone)}</td>
                            <td className="sf-num">{maskIdentity(b.identity)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div id="panel-booking" role="tabpanel" aria-labelledby="tab-booking" className="sf-split" style={{ gap: 'clamp(2rem, 4vw, 3.5rem)' }}>
              <div>
                <h2 className="sf-h2">Koltuk</h2>
                <div className="sf-stack" style={{ marginBottom: '1.5rem' }}>
                  <label className="sf-label" htmlFor="admin-trip">Sefer</label>
                  <span className="sf-select">
                    <select id="admin-trip" className="sf-input" value={selectedTripId} onChange={(e) => setSelectedTripId(e.target.value)}>
                      <option value="">Sefer seç</option>
                      {trips.map(t => (
                        <option key={t.id} value={t.id}>
                          #{t.id} {cityLabel(t.origin)} → {cityLabel(t.destination)}, {new Date(t.date).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                        </option>
                      ))}
                    </select>
                  </span>
                </div>
                {selectedTripId ? (
                  <>
                    <SeatLegend showRestricted={false} />
                    <SeatGrid
                      seats={seats}
                      selectedSeat={selectedSeat}
                      onSelect={(s) => setSelectedSeat(s.seat_number)}
                      label="Elle rezervasyon için koltuk haritası"
                    />
                  </>
                ) : (
                  <p className="sf-auth__note">Koltuk haritasını görmek için bir sefer seç.</p>
                )}
              </div>

              <div>
                <h2 className="sf-h2">Yolcu</h2>
                <form onSubmit={handleAdminBook}>
                  <div className="sf-form-grid">
                    <div className="sf-stack"><label className="sf-label" htmlFor="a-first">Ad</label><input id="a-first" type="text" required className="sf-input" value={passengerInfo.first_name} onChange={e => setPassengerInfo({...passengerInfo, first_name: e.target.value})} /></div>
                    <div className="sf-stack"><label className="sf-label" htmlFor="a-last">Soyad</label><input id="a-last" type="text" required className="sf-input" value={passengerInfo.last_name} onChange={e => setPassengerInfo({...passengerInfo, last_name: e.target.value})} /></div>
                    <div className="sf-stack">
                      <label className="sf-label" htmlFor="a-gender">Cinsiyet</label>
                      <span className="sf-select">
                        <select id="a-gender" className="sf-input" value={passengerInfo.gender} onChange={e => setPassengerInfo({...passengerInfo, gender: e.target.value})}>
                          <option value="female">{GENDER_LABEL.female}</option>
                          <option value="male">{GENDER_LABEL.male}</option>
                        </select>
                      </span>
                    </div>
                    <div className="sf-stack"><label className="sf-label" htmlFor="a-age">Yaş</label><input id="a-age" type="number" required className="sf-input" value={passengerInfo.age} onChange={e => setPassengerInfo({...passengerInfo, age: e.target.value})} /></div>
                    <div className="sf-stack is-full"><label className="sf-label" htmlFor="a-phone">Telefon</label><input id="a-phone" type="text" inputMode="numeric" required placeholder="5XXXXXXXXX" className="sf-input" value={passengerInfo.phone} onChange={e => setPassengerInfo({...passengerInfo, phone: e.target.value.replace(/\D/g, '')})} maxLength={11} /></div>
                    <div className="sf-stack is-full"><label className="sf-label" htmlFor="a-tc">TC kimlik no</label><input id="a-tc" type="text" required className="sf-input" value={passengerInfo.identity_number} onChange={e => setPassengerInfo({...passengerInfo, identity_number: e.target.value})} /></div>
                  </div>
                  <dl className="sf-info" style={{ marginTop: '2rem' }}>
                    <div className="sf-info__row"><dt>Seçili koltuk</dt><dd aria-live="polite">{selectedSeat || '—'}</dd></div>
                  </dl>
                  <button type="submit" className="sf-button" style={{ width: '100%', marginTop: '1.5rem' }} disabled={!selectedSeat}>
                    <span>Rezervasyonu kaydet</span>
                    <span className="sf-button__arrow" aria-hidden="true">→</span>
                  </button>
                </form>
              </div>
            </div>
          )}
        </section>

        <aside className="sf-admin__aside" aria-labelledby="live-title">
          <h2 id="live-title" className="sf-h2" style={{ fontSize: '1.75rem' }}>Canlı akış</h2>
          <p className="sf-auth__note" style={{ marginBottom: '1.25rem' }}>Redis üzerinden gelen rezervasyon olayları</p>
          {liveLogs.length === 0 ? (
            <p className="sf-loading" style={{ padding: '1rem 0' }}>
              <span className="sf-busy" aria-hidden="true" />
              <span>Olaylar dinleniyor</span>
            </p>
          ) : (
            <ol className="sf-log" aria-live="polite">
              {liveLogs.map(log => (
                <li key={log.id}>
                  <time>{log.receivedAt}</time>
                  <span>{log.message}</span>
                  <small>Sefer: {log.trip} · Koltuk: {log.seat}</small>
                </li>
              ))}
            </ol>
          )}
        </aside>
      </div>
    </div>
  );
}
