import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { Alert, Button, Input } from '../components/ui';
import { formatPrice, GENDER_LABEL, toMessage } from '../utils/messages';
import '../styles/pages/payment.css';

export default function PaymentPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const bookingData = location.state;

  const [cardInfo, setCardInfo] = useState({
    card_number: '',
    card_name: '',
    expiry: '',
    cvv: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const { addToast } = useToast();

  useEffect(() => {
    if (!bookingData) {
      navigate('/trips');
    }
  }, [bookingData, navigate]);

  if (!bookingData) return null;

  const validatePayment = () => {
    const { card_number, expiry, cvv } = cardInfo;
    if (!/^\d{16}$/.test(card_number.replace(/\s/g, ''))) return "Card number must be exactly 16 digits.";
    if (!/^\d{3}$/.test(cvv)) return "CVV must be 3 digits.";
    const expiryMatch = expiry.match(/^(\d{2})\/(\d{2})$/);
    if (!expiryMatch) return "Expiry must be in MM/YY format.";
    const month = parseInt(expiryMatch[1]);
    const year = parseInt(`20${expiryMatch[2]}`);
    const now = new Date();
    const expiryDate = new Date(year, month - 1);
    if (month < 1 || month > 12) return "Invalid month in expiry.";
    if (expiryDate < now) return "Expiry date must be in the future.";
    return null;
  };

  const handlePayment = async (e) => {
    e.preventDefault();
    setError('');
    const validationError = validatePayment();
    if (validationError) {
      addToast(validationError, 'error');
      return;
    }
    setLoading(true);
    try {
      await api.post('/payment', {
        ...cardInfo,
        card_number: cardInfo.card_number.replace(/\s/g, ''),
        amount: 500.00
      });
      await api.post('/book', {
        trip_id: bookingData.tripId,
        seat_number: bookingData.seatNumber,
        ...bookingData.passengerInfo
      });
      addToast('Payment successful! Your journey is confirmed.', 'success');
      setSuccess(true);
      setTimeout(() => navigate('/trips'), 4000);
    } catch (err) {
      const msg = toMessage(err.response?.data?.detail, 'Transaction failed. Please try again.');
      addToast(msg, 'error');
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const formatCardNumber = (value) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    const matches = v.match(/\d{4,16}/g);
    const match = (matches && matches[0]) || '';
    const parts = [];
    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }
    return parts.length > 0 ? parts.join(' ') : v;
  };

  const passenger = bookingData.passengerInfo;

  const summary = (
    <dl className="sf-info">
      <div className="sf-info__row"><dt>Passenger</dt><dd>{passenger.first_name} {passenger.last_name}</dd></div>
      <div className="sf-info__row"><dt>Gender</dt><dd>{GENDER_LABEL[passenger.gender] || passenger.gender}</dd></div>
      <div className="sf-info__row"><dt>Trip</dt><dd>#{bookingData.tripId}</dd></div>
      <div className="sf-info__row"><dt>Seat</dt><dd>{bookingData.seatNumber}</dd></div>
      <div className="sf-info__row"><dt>Total</dt><dd className="sf-num">{formatPrice(500)}</dd></div>
    </dl>
  );

  if (success) {
    return (
      <div className="sf-done" role="status">
        <div>
          <p className="sf-eyebrow">Payment complete</p>
          <h1 className="sf-display">You&apos;re all<br /><em>set.</em></h1>
        </div>
        <div className="sf-done__aside">
          {summary}
          <p className="sf-loading" style={{ padding: 0 }}>
            <span className="sf-busy" aria-hidden="true" />
            <span>Taking you back to trips in a few seconds</span>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="sf-page">
      <button type="button" className="sf-back" onClick={() => navigate(-1)}>
        <span aria-hidden="true">←</span>
        <span>Back to seat selection</span>
      </button>

      <div className="sf-split">
        <section aria-labelledby="payment-title">
          <header className="sf-page__head">
            <p className="sf-eyebrow">Final step</p>
            <h1 id="payment-title" className="sf-title">Payment<br /><em>details.</em></h1>
            <p className="sf-lede">This is a simulation: no real payment is taken and card details are not stored.</p>
          </header>

          {error && <Alert className="sf-pay__error">{error}</Alert>}

          <form onSubmit={handlePayment} aria-busy={loading}>
            <div className="sf-form-grid">
              <Input
                id="card-name" className="is-full" label="Cardholder name" type="text" required autoComplete="cc-name"
                placeholder="FULL NAME ON CARD"
                value={cardInfo.card_name} onChange={e => setCardInfo({...cardInfo, card_name: e.target.value.toUpperCase()})}
              />
              <Input
                id="card-number" className="is-full sf-num" label="Card number" type="text" required placeholder="0000 0000 0000 0000"
                inputMode="numeric" autoComplete="cc-number"
                value={cardInfo.card_number} onChange={e => setCardInfo({...cardInfo, card_number: formatCardNumber(e.target.value)})}
                maxLength="19"
              />
              <Input
                id="card-expiry" className="sf-num" label="Expiry date" type="text" required placeholder="MM/YY"
                inputMode="numeric" autoComplete="cc-exp"
                value={cardInfo.expiry} onChange={e => {
                  let v = e.target.value.replace(/[^0-9/]/g, '');
                  if (v.length === 2 && !v.includes('/')) v += '/';
                  setCardInfo({...cardInfo, expiry: v});
                }}
                maxLength="5"
              />
              <Input
                id="card-cvv" className="sf-num" label="CVV" type="password" required placeholder="•••"
                inputMode="numeric" autoComplete="cc-csc"
                value={cardInfo.cvv} onChange={e => setCardInfo({...cardInfo, cvv: e.target.value.replace(/\D/g, '')})}
                maxLength="3"
              />
            </div>

            <div className="sf-pay__submit">
              <Button type="submit" block disabled={loading} busy={loading}>
                {loading ? 'Processing' : `Pay ${formatPrice(500)}`}
              </Button>
            </div>
          </form>
        </section>

        <aside className="sf-sticky" aria-labelledby="order-title">
          <h2 id="order-title" className="sf-h2">Order summary</h2>
          {summary}
        </aside>
      </div>
    </div>
  );
}
