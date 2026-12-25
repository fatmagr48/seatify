import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { formatPrice, toMessage } from '../utils/messages';

const GENDER_LABEL = { female: 'Kadın', male: 'Erkek' };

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
    if (!/^\d{16}$/.test(card_number.replace(/\s/g, ''))) return "Kart numarası 16 haneli olmalı.";
    if (!/^\d{3}$/.test(cvv)) return "CVV 3 haneli olmalı.";
    const expiryMatch = expiry.match(/^(\d{2})\/(\d{2})$/);
    if (!expiryMatch) return "Son kullanma tarihi AA/YY biçiminde olmalı.";
    const month = parseInt(expiryMatch[1]);
    const year = parseInt(`20${expiryMatch[2]}`);
    const now = new Date();
    const expiryDate = new Date(year, month - 1);
    if (month < 1 || month > 12) return "Son kullanma tarihindeki ay geçersiz.";
    if (expiryDate < now) return "Kartın son kullanma tarihi geçmiş.";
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
      addToast('Ödeme alındı, biletin hazır.', 'success');
      setSuccess(true);
      setTimeout(() => navigate('/trips'), 4000);
    } catch (err) {
      const msg = toMessage(err.response?.data?.detail, 'İşlem tamamlanamadı. Lütfen tekrar dene.');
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
      <div className="sf-info__row"><dt>Yolcu</dt><dd>{passenger.first_name} {passenger.last_name}</dd></div>
      <div className="sf-info__row"><dt>Cinsiyet</dt><dd>{GENDER_LABEL[passenger.gender] || passenger.gender}</dd></div>
      <div className="sf-info__row"><dt>Sefer</dt><dd>#{bookingData.tripId}</dd></div>
      <div className="sf-info__row"><dt>Koltuk</dt><dd>{bookingData.seatNumber}</dd></div>
      <div className="sf-info__row"><dt>Tutar</dt><dd>{formatPrice(500)}</dd></div>
    </dl>
  );

  if (success) {
    return (
      <div className="sf-done" role="status">
        <div>
          <p className="sf-eyebrow">Ödeme tamamlandı</p>
          <h1 className="sf-display">Biletin<br /><em>hazır.</em></h1>
        </div>
        {summary}
        <div className="sf-loading" style={{ padding: 0 }}>
          <span className="sf-busy" aria-hidden="true" />
          <span>Birkaç saniye içinde seferlere dönülüyor</span>
        </div>
      </div>
    );
  }

  return (
    <div className="sf-page">
      <button type="button" className="sf-back" onClick={() => navigate(-1)}>
        <span aria-hidden="true">←</span>
        <span>Koltuk seçimine dön</span>
      </button>

      <div className="sf-split">
        <section aria-labelledby="payment-title">
          <header className="sf-page__head">
            <p className="sf-eyebrow">Son adım</p>
            <h1 id="payment-title" className="sf-title">Ödeme<br /><em>bilgileri.</em></h1>
            <p className="sf-lede">Bu bir simülasyondur; gerçek bir ödeme alınmaz ve kart bilgisi saklanmaz.</p>
          </header>

          {error && (
            <div className="sf-alert" role="alert" style={{ marginBottom: '1.5rem' }}>
              <span className="sf-alert__label">Hata</span>
              <p>{error}</p>
            </div>
          )}

          <form onSubmit={handlePayment} aria-busy={loading}>
            <div className="sf-form-grid">
              <div className="sf-stack is-full">
                <label className="sf-label" htmlFor="card-name">Kart üzerindeki ad</label>
                <input
                  id="card-name" type="text" required className="sf-input" autoComplete="cc-name"
                  value={cardInfo.card_name} onChange={e => setCardInfo({...cardInfo, card_name: e.target.value.toUpperCase()})}
                />
              </div>
              <div className="sf-stack is-full">
                <label className="sf-label" htmlFor="card-number">Kart numarası</label>
                <input
                  id="card-number" type="text" required className="sf-input sf-num" placeholder="0000 0000 0000 0000"
                  inputMode="numeric" autoComplete="cc-number"
                  value={cardInfo.card_number} onChange={e => setCardInfo({...cardInfo, card_number: formatCardNumber(e.target.value)})}
                  maxLength="19"
                />
              </div>
              <div className="sf-stack">
                <label className="sf-label" htmlFor="card-expiry">Son kullanma (AA/YY)</label>
                <input
                  id="card-expiry" type="text" required className="sf-input sf-num" placeholder="AA/YY"
                  inputMode="numeric" autoComplete="cc-exp"
                  value={cardInfo.expiry} onChange={e => {
                    let v = e.target.value.replace(/[^0-9/]/g, '');
                    if (v.length === 2 && !v.includes('/')) v += '/';
                    setCardInfo({...cardInfo, expiry: v});
                  }}
                  maxLength="5"
                />
              </div>
              <div className="sf-stack">
                <label className="sf-label" htmlFor="card-cvv">CVV</label>
                <input
                  id="card-cvv" type="password" required className="sf-input sf-num" placeholder="•••"
                  inputMode="numeric" autoComplete="cc-csc"
                  value={cardInfo.cvv} onChange={e => setCardInfo({...cardInfo, cvv: e.target.value.replace(/\D/g, '')})}
                  maxLength="3"
                />
              </div>
            </div>

            <div style={{ marginTop: '2.25rem' }}>
              <button type="submit" className="sf-button" style={{ width: '100%' }} disabled={loading}>
                <span>{loading ? 'Ödeme işleniyor' : `${formatPrice(500)} öde`}</span>
                {loading
                  ? <span className="sf-busy" aria-hidden="true" />
                  : <span className="sf-button__arrow" aria-hidden="true">→</span>}
              </button>
            </div>
          </form>
        </section>

        <aside className="sf-sticky" aria-labelledby="order-title">
          <h2 id="order-title" className="sf-h2">Sipariş özeti</h2>
          {summary}
        </aside>
      </div>
    </div>
  );
}
