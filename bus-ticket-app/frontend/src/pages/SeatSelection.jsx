import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import SeatGrid, { SeatLegend } from '../components/SeatGrid';
import { Alert, Button, CloseIcon, Input, Select } from '../components/ui';
import { formatPrice, GENDER_LABEL } from '../utils/messages';
import '../styles/pages/seats.css';

const TICKET_PRICE = 500;
const FEW_SEATS = 5; // bu sayı ve altı: "Few seats left" etiketi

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
       setError('Failed to load seats. Refresh the page to try again.');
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
      addToast('This seat cannot be selected due to gender rules', 'error');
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
      addToast('Please enter a valid 11-digit Turkish ID.', 'error');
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
          <span>Preparing the cabin layout</span>
        </div>
      </div>
    );
  }

  const field = (key) => ({
    value: passengerInfo[key],
    onChange: (e) => setPassengerInfo({ ...passengerInfo, [key]: e.target.value }),
  });

  return (
    <div className="sf-page">
      <button type="button" className="sf-back" onClick={() => navigate(-1)}>
        <span aria-hidden="true">←</span>
        <span>Back to trips</span>
      </button>

      <div className="sf-split">
        <section aria-labelledby="seat-title">
          <header className="sf-page__head">
            <p className="sf-eyebrow">Trip #{tripId}</p>
            <h1 id="seat-title" className="sf-title">Select your<br /><em>seat.</em></h1>
          </header>

          <div className="sf-seats__for">
            <span className="sf-label" id="gender-label">Booking as</span>
            <div className="sf-toggle" role="group" aria-labelledby="gender-label">
              <button type="button" aria-pressed={passengerInfo.gender === 'female'} onClick={() => setGender('female')}>
                Female
              </button>
              <button type="button" aria-pressed={passengerInfo.gender === 'male'} onClick={() => setGender('male')}>
                Male
              </button>
            </div>
          </div>

          {error && <Alert className="sf-seats__error">{error}</Alert>}

          <SeatLegend />

          {seats.length === 0 && !error ? (
            <div className="sf-empty">
              <h2 className="sf-empty__title">No seat data for this trip.</h2>
              <p>Try another trip.</p>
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

        <aside className="sf-sticky sf-seats__summary" aria-labelledby="summary-title">
          <h2 id="summary-title" className="sf-h2">Ticket summary</h2>
          <dl className="sf-info">
            <div className="sf-info__row"><dt>Trip</dt><dd>#{tripId}</dd></div>
            <div className="sf-info__row"><dt>Passenger</dt><dd>{GENDER_LABEL[passengerInfo.gender]}</dd></div>
            <div className="sf-info__row">
              <dt>Seat</dt>
              <dd aria-live="polite">{selectedSeat || '—'}</dd>
            </div>
            <div className="sf-info__row">
              <dt>Free seats</dt>
              <dd className="sf-num">
                {freeCount > 0 && freeCount <= FEW_SEATS && <span className="sf-tag sf-tag--pink">Few seats left</span>}
                {freeCount} / {seats.length}
              </dd>
            </div>
            <div className="sf-info__row"><dt>Price</dt><dd className="sf-num">{formatPrice(TICKET_PRICE)}</dd></div>
            {inspected?.is_reserved && (
              <div className="sf-info__row">
                <dt>{inspected.seat_number}</dt>
                <dd>{inspected.first_name}, {GENDER_LABEL[inspected.gender]?.toLowerCase()} passenger</dd>
              </div>
            )}
          </dl>

          <div className="sf-seats__next">
            {selectedSeat ? (
              <Button ref={openButtonRef} block onClick={() => setShowModal(true)}>
                Book this seat
              </Button>
            ) : (
              <p className="sf-note">Choose a free seat on the map to continue.</p>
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
                <p className="sf-eyebrow">Seat {selectedSeat}</p>
                <h2 id="passenger-title" className="sf-title sf-sheet__title">
                  Passenger<br /><em>details.</em>
                </h2>
              </div>
              <button type="button" className="sf-icon-button" onClick={() => setShowModal(false)} aria-label="Close passenger details">
                <CloseIcon />
              </button>
            </div>

            <form onSubmit={handleNextStep}>
              <div className="sf-form-grid">
                <Input id="p-first" label="First name" type="text" required autoComplete="given-name" {...field('first_name')} />
                <Input id="p-last" label="Last name" type="text" required autoComplete="family-name" {...field('last_name')} />
                <Select id="p-gender" label="Gender" {...field('gender')}>
                  <option value="female">{GENDER_LABEL.female}</option>
                  <option value="male">{GENDER_LABEL.male}</option>
                </Select>
                <Input id="p-age" label="Age" type="number" required inputMode="numeric" {...field('age')} />
                <Input id="p-phone" className="is-full" label="Phone number" type="tel" required autoComplete="tel" placeholder="05XXXXXXXXX" {...field('phone')} />
                <Input id="p-tc" className="is-full" label="Turkish ID (TC No)" type="text" required inputMode="numeric" maxLength={11} {...field('identity_number')} />
              </div>
              <div className="sf-sheet__actions">
                <Button variant="ghost" arrow={false} onClick={() => setShowModal(false)}>Back</Button>
                <Button type="submit">Proceed to payment</Button>
              </div>
            </form>
          </div>
        </>
      )}
    </div>
  );
}
