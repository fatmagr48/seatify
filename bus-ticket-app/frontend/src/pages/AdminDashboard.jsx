import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../services/api';
import SeatGrid, { SeatLegend } from '../components/SeatGrid';
import { useToast } from '../context/ToastContext';
import { Alert, Button, Input, Select } from '../components/ui';
import { cityLabel, formatDay, formatTime, GENDER_LABEL, plural, toMessage } from '../utils/messages';
import '../styles/pages/admin.css';

const maskPhone = (phone) => {
  if (!phone || phone.length < 7) return phone;
  return `${phone.slice(0, 3)}***${phone.slice(-4)}`;
};

const maskIdentity = (id) => {
  if (!id || id.length < 5) return id;
  return `${id.slice(0, 3)}*****${id.slice(-2)}`;
};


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
  const { addToast } = useToast();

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
      setError('Failed to load bookings');
    }
  };

  const fetchTrips = async () => {
    try {
      const res = await api.get('/trips');
      setTrips(res.data);
    } catch {
      setError('Failed to load trips');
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
    // Backend ilk mesajda admin token'ını bekler (token URL'ye yazılmaz, loglara düşmesin)
    ws.onopen = () => ws.send(JSON.stringify({ type: 'auth', token: localStorage.getItem('token') }));
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      setLiveLogs(prev => [{
        id: Date.now(),
        ...data,
        receivedAt: new Date().toLocaleTimeString('en-GB')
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
          setError('Failed to load seats');
        }
      };
      fetchSeats();
    }
  }, [selectedTripId]);

  const handleAdminBook = async (e) => {
    e.preventDefault();
    if (!selectedSeat) return addToast('Please select a seat', 'error');

    // Phone validation: 10-11 digits
    const phoneRegex = /^\d{10,11}$/;
    if (!phoneRegex.test(passengerInfo.phone)) {
      return addToast('Phone number must be between 10 and 11 digits', 'error');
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
      addToast(`Seat ${selectedSeat} booked`, 'success');
    } catch (err) {
      addToast(toMessage(err.response?.data?.detail, 'Booking failed'), 'error');
    }
  };

  const tabs = [
    { id: 'records', label: 'Records' },
    { id: 'booking', label: 'Manual booking' },
  ];

  const field = (key) => ({
    value: passengerInfo[key],
    onChange: (e) => setPassengerInfo({ ...passengerInfo, [key]: e.target.value }),
  });

  return (
    <div className="sf-page">
      <header className="sf-page__head">
        <p className="sf-eyebrow">Admin</p>
        <h1 className="sf-title">Control<br /><em>center.</em></h1>
      </header>

      <div className="sf-admin">
        <section aria-label="Admin tools">
          <div className="sf-tabs" role="tablist" aria-label="Admin sections">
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

          {error && <Alert className="sf-admin__error">{error}</Alert>}

          {activeTab === 'records' ? (
            <div id="panel-records" role="tabpanel" aria-labelledby="tab-records">
              {loading ? (
                <div className="sf-loading" role="status">
                  <span className="sf-busy" aria-hidden="true" />
                  <span>Loading records</span>
                </div>
              ) : bookings.length === 0 ? (
                <div className="sf-empty">
                  <h2 className="sf-empty__title">No bookings yet.</h2>
                  <p>Bookings will appear here as passengers buy tickets.</p>
                </div>
              ) : (
                <>
                  <p className="sf-label sf-admin__count">{plural(bookings.length, 'booking')}</p>
                  <div className="sf-table-wrap" tabIndex={0} role="region" aria-label="Bookings table">
                    <table className="sf-table">
                      <thead>
                        <tr>
                          <th scope="col">Passenger</th>
                          <th scope="col">Route</th>
                          <th scope="col">Departure</th>
                          <th scope="col">Seat</th>
                          <th scope="col">Phone</th>
                          <th scope="col">Turkish ID</th>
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
            <div id="panel-booking" role="tabpanel" aria-labelledby="tab-booking" className="sf-split sf-admin__booking">
              <div>
                <h2 className="sf-h2">Seat</h2>
                <Select
                  id="admin-trip"
                  label="Trip"
                  className="sf-admin__trip"
                  value={selectedTripId}
                  onChange={(e) => setSelectedTripId(e.target.value)}
                >
                  <option value="">Select a trip</option>
                  {trips.map(t => (
                    <option key={t.id} value={t.id}>
                      #{t.id} {cityLabel(t.origin)} → {cityLabel(t.destination)}, {formatDay(t.date)} {formatTime(t.date)}
                    </option>
                  ))}
                </Select>
                {selectedTripId ? (
                  <>
                    <SeatLegend showRestricted={false} />
                    <SeatGrid
                      seats={seats}
                      selectedSeat={selectedSeat}
                      onSelect={(s) => setSelectedSeat(s.seat_number)}
                      label="Seat map for manual booking"
                    />
                  </>
                ) : (
                  <p className="sf-note">Choose a trip to see its seat map.</p>
                )}
              </div>

              <div>
                <h2 className="sf-h2">Passenger</h2>
                <form onSubmit={handleAdminBook}>
                  <div className="sf-form-grid">
                    <Input id="a-first" label="First name" type="text" required {...field('first_name')} />
                    <Input id="a-last" label="Last name" type="text" required {...field('last_name')} />
                    <Select id="a-gender" label="Gender" {...field('gender')}>
                      <option value="female">{GENDER_LABEL.female}</option>
                      <option value="male">{GENDER_LABEL.male}</option>
                    </Select>
                    <Input id="a-age" label="Age" type="number" required {...field('age')} />
                    <Input
                      id="a-phone" className="is-full" label="Phone number" type="text" inputMode="numeric" required
                      placeholder="5XXXXXXXXX" maxLength={11}
                      value={passengerInfo.phone}
                      onChange={e => setPassengerInfo({...passengerInfo, phone: e.target.value.replace(/\D/g, '')})}
                    />
                    <Input id="a-tc" className="is-full" label="Turkish ID (TC No)" type="text" required {...field('identity_number')} />
                  </div>
                  <dl className="sf-info sf-admin__selected">
                    <div className="sf-info__row"><dt>Selected seat</dt><dd aria-live="polite">{selectedSeat || '—'}</dd></div>
                  </dl>
                  <Button type="submit" block className="sf-admin__submit" disabled={!selectedSeat}>
                    Reserve now
                  </Button>
                </form>
              </div>
            </div>
          )}
        </section>

        <aside className="sf-admin__aside" aria-labelledby="live-title">
          <h2 id="live-title" className="sf-h2">Live feed</h2>
          <p className="sf-note sf-admin__count">Booking events from Redis</p>
          {liveLogs.length === 0 ? (
            <p className="sf-loading" style={{ padding: '1rem 0' }}>
              <span className="sf-busy" aria-hidden="true" />
              <span>Listening for events</span>
            </p>
          ) : (
            <ol className="sf-log" aria-live="polite">
              {liveLogs.map(log => (
                <li key={log.id}>
                  <time>{log.receivedAt}</time>
                  <span>{log.message}</span>
                  <small>Trip: {log.trip} · Seat: {log.seat}</small>
                </li>
              ))}
            </ol>
          )}
        </aside>
      </div>
    </div>
  );
}
