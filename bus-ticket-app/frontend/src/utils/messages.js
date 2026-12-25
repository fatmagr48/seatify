// Ekranda gösterilecek metinler için küçük yardımcılar.
// Yalnızca GÖRÜNTÜYÜ biçimlendirir: API'ye giden ve veritabanındaki değerler değişmez.

const LOCALE = 'en-GB';

/**
 * err.response.data.detail -> ekranda gösterilecek metin.
 * FastAPI doğrulama hatalarında detail bir dizi olabilir; React bunu doğrudan
 * gösteremez (sayfa çöker), bu yüzden metne çevrilir.
 */
export function toMessage(detail, fallback) {
  const clean = (text) => String(text).replace(/^Value error,\s*/, '');
  if (!detail) return fallback;
  if (Array.isArray(detail)) {
    const text = detail.map((d) => clean(d?.msg ?? '')).filter(Boolean).join(' ');
    return text || fallback;
  }
  if (typeof detail !== 'string') return fallback;
  return clean(detail);
}

// Veride şehirler ASCII yazılmış ("Istanbul"). Ekranda doğru yazımla gösterilir;
// arama isteğine yine veritabanındaki değer ("Istanbul") gider.
const CITY_LABELS = { Istanbul: 'İstanbul', Izmir: 'İzmir' };
export const cityLabel = (city) => CITY_LABELS[city] || city;

/** 500 -> "₺500.00" */
export const formatPrice = (amount) =>
  new Intl.NumberFormat(LOCALE, { style: 'currency', currency: 'TRY', currencyDisplay: 'narrowSymbol' }).format(amount);

/** -> "08:00" (24 saat) */
export const formatTime = (date) =>
  new Date(date).toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' });

/** -> "Fri 25 December" */
export const formatDay = (date) =>
  new Date(date).toLocaleDateString(LOCALE, { weekday: 'short', day: 'numeric', month: 'long' });

/** "2026-12-25" (input[type=date] değeri) -> "25 December"; yerel saatle okunur */
export const formatInputDate = (value) =>
  new Date(`${value}T00:00`).toLocaleDateString(LOCALE, { day: 'numeric', month: 'long' });

/** Bugünün tarihi input[type=date] biçiminde (yerel saat) */
export const todayInputValue = () => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const GENDER_LABEL = { female: 'Female', male: 'Male' };

export const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
