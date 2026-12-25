import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import SeatGrid, { SeatLegend } from '../components/SeatGrid';
import { formatPrice } from '../utils/messages';

const TICKET_PRICE = 500;
const GENDER_LABEL = { female: 'Kadın', male: 'Erkek' };

export default function SeatSelection() {
  const { tripId } = useParams();
  const navigate = useNavigate();
  const [seats, setSeats] = useState([]);
  const [selectedSeat, setSelectedSeat] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [hoveredSeat, setHoveredSeat] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [passengerInfo, setPassengerInfo] = useState({
    first_name: '',
    last_name: '',
    gender: 'female',
    age: '',
    phone: '',
    identity_number: ''
  });
  const wsRef = useRef(null);
  const openButtonRef = useRef(null);
  const sheetRef = useRef(null);
  const { addToast } = useToast();

  const fetchSeats = async () => {
    try {
      const res = await api.get(`/seats/${tripId}`);
      console.log("Seats API Response:", res.data);
      setSeats(res.data);
    } catch {
       setError('Koltuk bilgisi alınamadı. Sayfayı yenileyip tekrar dene.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSeats();
    const ws = new WebSocket(`ws://localhost:8000/ws/trips/${tripId}`);
    wsRef.current = ws;
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'seat_update') {
        setSeats(prev => prev.map(s => s.seat_number === data.seat_number ? {
          ...s,
          is_reserved: true,
          status: 'reserved',
          gender: data.gender,
          first_name: data.first_name || s.first_name
        } : s));
        setSelectedSeat(prev => (prev === data.seat_number ? null : prev));
      } else if (data.type === 'trip_reset') {
        fetchSeats();
      }
    };
    return () => ws.close();
  }, [tripId]);

  // Yolcu bilgisi paneli: açılınca ilk alana odaklan, Esc kapatır, Tab panelde kalır
  useEffect(() => {
    if (!showModal) return undefined;
    const sheet = sheetRef.current;
    const opener = openButtonRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    (sheet?.querySelector('input') || sheet?.querySelector('button'))?.focus();

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setShowModal(false);
        return;
      }
      if (e.key !== 'Tab' || !sheet) return;
      const items = [...sheet.querySelectorAll('input, select, button:not([disabled])')];
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
      opener?.focus();
    };
  }, [showModal]);

  const handleSeatClick = (seat) => {
    if (seat.is_reserved) return;
    setError('');

    const restriction = getGenderRestrictionError(seat.seat_number, passengerInfo.gender);
    if (restriction) {
      addToast('Yan koltuktaki yolcunun cinsiyeti farklı olduğu için bu koltuk seçilemez.', 'error');
      return;
    }

    setSelectedSeat(seat.seat_number === selectedSeat ? null : seat.seat_number);
  };

  const validateTC = (tc) => {
    if (!tc || tc.length !== 11 || !/^\d+$/.test(tc)) return false;
    if (tc[0] === '0') return false;
    const digits = tc.split('').map(Number);
    const sumOdd = digits[0] + digits[2] + digits[4] + digits[6] + digits[8];
    const sumEven = digits[1] + digits[3] + digits[5] + digits[7];
    const d10 = ((sumOdd * 7) - sumEven) % 10;
    if (d10 !== digits[9]) return false;
    const d11 = digits.slice(0, 10).reduce((a, b) => a + b, 0) % 10;
    if (d11 !== digits[10]) return false;
    return true;
  };

  const getGenderRestrictionError = (seatNumber, gender) => {
    let neighborNumber = null;
    if (seatNumber.endsWith('A')) neighborNumber = seatNumber.replace('A', 'B');
    else if (seatNumber.endsWith('B')) neighborNumber = seatNumber.replace('B', 'A');
    if (!neighborNumber) return null;
    const neighbor = seats.find(s => s.seat_number === neighborNumber);
    if (neighbor && neighbor.is_reserved && neighbor.gender !== gender) {
      return "Cannot select this seat due to gender rules";
    }
    return null;
  };

  const handleNextStep = (e) => {
    e.preventDefault();
    setError('');
    if (!validateTC(passengerInfo.identity_number)) {
      addToast('Lütfen geçerli, 11 haneli bir TC kimlik numarası gir.', 'error');
      return;
    }
    navigate('/payment', {
      state: {
        tripId: parseInt(tripId),
        seatNumber: selectedSeat,
        passengerInfo: { ...passengerInfo, age: parseInt(passengerInfo.age) }
      }
    });
  };

  const setGender = (gender) => {
    setPassengerInfo({ ...passengerInfo, gender });
    setSelectedSeat(null);
  };

  const inspected = hoveredSeat ? seats.find(s => s.seat_number === hoveredSeat) : null;
  const freeCount = seats.filter(s => !s.is_reserved).length;

  if (loading && !showModal) {
    return (
      <div className="sf-page">
        <div className="sf-loading" role="status">
          <span className="sf-busy" aria-hidden="true" />
          <span>Koltuk düzeni hazırlanıyor</span>
        </div>
      </div>
    );
  }

  return (
    <div className="sf-page">
      <button type="button" className="sf-back" onClick={() => navigate(-1)}>
        <span aria-hidden="true">←</span>
        <span>Seferlere dön</span>
      </button>

      <div className="sf-split">
        <section aria-labelledby="seat-title">
          <header className="sf-page__head">
            <p className="sf-eyebrow">Sefer #{tripId}</p>
            <h1 id="seat-title" className="sf-title">Koltuğunu<br /><em>seç.</em></h1>
          </header>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '1rem 1.5rem', marginBottom: '1.75rem' }}>
            <span className="sf-label" id="gender-label">Kimin için</span>
            <div className="sf-toggle" role="group" aria-labelledby="gender-label">
              <button type="button" aria-pressed={passengerInfo.gender === 'female'} onClick={() => setGender('female')}>
                Kadın yolcu
              </button>
              <button type="button" aria-pressed={passengerInfo.gender === 'male'} onClick={() => setGender('male')}>
                Erkek yolcu
              </button>
            </div>
          </div>

          {error && (
            <div className="sf-alert" role="alert" style={{ marginBottom: '1.5rem' }}>
              <span className="sf-alert__label">Hata</span>
              <p>{error}</p>
            </div>
          )}

          <SeatLegend />

          {seats.length === 0 && !error ? (
            <div className="sf-empty">
              <h2 className="sf-empty__title">Bu sefer için koltuk bilgisi yok.</h2>
              <p>Başka bir sefer seçmeyi dene.</p>
            </div>
          ) : (
            <SeatGrid
              seats={seats}
              selectedSeat={selectedSeat}
              isRestricted={(sn) => !!getGenderRestrictionError(sn, passengerInfo.gender)}
              onSelect={handleSeatClick}
              onInspect={(seat) => setHoveredSeat(seat ? seat.seat_number : null)}
            />
          )}
        </section>

        <aside className="sf-sticky" aria-labelledby="summary-title">
          <h2 id="summary-title" className="sf-h2">Bilet özeti</h2>
          <dl className="sf-info">
            <div className="sf-info__row"><dt>Sefer</dt><dd>#{tripId}</dd></div>
            <div className="sf-info__row"><dt>Yolcu</dt><dd>{GENDER_LABEL[passengerInfo.gender]}</dd></div>
            <div className="sf-info__row">
              <dt>Koltuk</dt>
              <dd aria-live="polite">{selectedSeat || '—'}</dd>
            </div>
            <div className="sf-info__row"><dt>Boş koltuk</dt><dd>{freeCount} / {seats.length}</dd></div>
            <div className="sf-info__row"><dt>Ücret</dt><dd>{formatPrice(TICKET_PRICE)}</dd></div>
            {inspected?.is_reserved && (
              <div className="sf-info__row">
                <dt>{inspected.seat_number}</dt>
                <dd>{inspected.first_name}, {GENDER_LABEL[inspected.gender]?.toLocaleLowerCase('tr-TR')} yolcu</dd>
              </div>
            )}
          </dl>

          <div style={{ marginTop: '1.75rem' }}>
            {selectedSeat ? (
              <button ref={openButtonRef} type="button" className="sf-button" style={{ width: '100%' }} onClick={() => setShowModal(true)}>
                <span>Yolcu bilgilerine geç</span>
                <span className="sf-button__arrow" aria-hidden="true">→</span>
              </button>
            ) : (
              <p className="sf-auth__note">Devam etmek için haritadan boş bir koltuk seç.</p>
            )}
          </div>
        </aside>
      </div>

      {showModal && (
        <>
          <div className="sf-sheet-backdrop" onClick={() => setShowModal(false)} aria-hidden="true" />
          <div ref={sheetRef} className="sf-sheet" role="dialog" aria-modal="true" aria-labelledby="passenger-title">
            <div className="sf-sheet__head">
              <div>
                <p className="sf-eyebrow">Koltuk {selectedSeat}</p>
                <h2 id="passenger-title" className="sf-title" style={{ fontSize: 'clamp(2.75rem, 6vw, 4.5rem)' }}>
                  Yolcu<br /><em>bilgileri.</em>
                </h2>
              </div>
              <button type="button" className="sf-icon-button" onClick={() => setShowModal(false)} aria-label="Pencereyi kapat">
                <span aria-hidden="true">×</span>
              </button>
            </div>

            <form onSubmit={handleNextStep}>
              <div className="sf-form-grid">
                <div className="sf-stack">
                  <label className="sf-label" htmlFor="p-first">Ad</label>
                  <input id="p-first" type="text" required autoComplete="given-name" className="sf-input" value={passengerInfo.first_name} onChange={e => setPassengerInfo({...passengerInfo, first_name: e.target.value})} />
                </div>
                <div className="sf-stack">
                  <label className="sf-label" htmlFor="p-last">Soyad</label>
                  <input id="p-last" type="text" required autoComplete="family-name" className="sf-input" value={passengerInfo.last_name} onChange={e => setPassengerInfo({...passengerInfo, last_name: e.target.value})} />
                </div>
                <div className="sf-stack">
                  <label className="sf-label" htmlFor="p-gender">Cinsiyet</label>
                  <span className="sf-select">
                    <select id="p-gender" className="sf-input" value={passengerInfo.gender} onChange={e => setPassengerInfo({...passengerInfo, gender: e.target.value})}>
                      <option value="female">Kadın</option>
                      <option value="male">Erkek</option>
                    </select>
                  </span>
                </div>
                <div className="sf-stack">
                  <label className="sf-label" htmlFor="p-age">Yaş</label>
                  <input id="p-age" type="number" required inputMode="numeric" className="sf-input" value={passengerInfo.age} onChange={e => setPassengerInfo({...passengerInfo, age: e.target.value})} />
                </div>
                <div className="sf-stack is-full">
                  <label className="sf-label" htmlFor="p-phone">Telefon</label>
                  <input id="p-phone" type="tel" required autoComplete="tel" placeholder="05XXXXXXXXX" className="sf-input" value={passengerInfo.phone} onChange={e => setPassengerInfo({...passengerInfo, phone: e.target.value})} />
                </div>
                <div className="sf-stack is-full">
                  <label className="sf-label" htmlFor="p-tc">TC kimlik no</label>
                  <input id="p-tc" type="text" required inputMode="numeric" maxLength={11} className="sf-input" value={passengerInfo.identity_number} onChange={e => setPassengerInfo({...passengerInfo, identity_number: e.target.value})} />
                </div>
              </div>
              <div className="sf-sheet__actions">
                <button type="button" className="sf-button sf-button--ghost" onClick={() => setShowModal(false)}>
                  <span>Geri</span>
                </button>
                <button type="submit" className="sf-button">
                  <span>Ödemeye geç</span>
                  <span className="sf-button__arrow" aria-hidden="true">→</span>
                </button>
              </div>
            </form>
          </div>
        </>
      )}
    </div>
  );
}
