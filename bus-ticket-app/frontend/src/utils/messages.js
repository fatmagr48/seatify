// Backend'in İngilizce hata metinlerini YALNIZCA görüntülemede Türkçeye çevirir.
// API çağrıları ve mantık değişmez; bilinmeyen bir metin olduğu gibi gösterilir.
const TRANSLATIONS = {
  'Incorrect email or password': 'E-posta veya şifre hatalı.',
  'Email already registered': 'Bu e-posta adresiyle zaten bir hesap var.',
  'Seat already reserved': 'Bu koltuk az önce satıldı. Lütfen başka bir koltuk seç.',
  'Cannot select this seat due to gender rules': 'Yan koltuktaki yolcunun cinsiyeti farklı olduğu için bu koltuk seçilemez.',
  'Invalid Turkish ID number': 'TC kimlik numarası geçersiz.',
  'This trip has reached its booking limit for normal users. Please contact administration.':
    'Bu seferin çevrim içi satış kotası doldu. Lütfen yönetimle iletişime geç.',
  'Card number must be 16 digits': 'Kart numarası 16 haneli olmalı.',
  'CVV must be 3 digits': 'CVV 3 haneli olmalı.',
  'Expiry must be in MM/YY format': 'Son kullanma tarihi AA/YY biçiminde olmalı.',
  'Not enough privileges': 'Bu işlem için yetkin yok.',
  'Could not validate credentials': 'Oturumun doğrulanamadı, lütfen tekrar giriş yap.',
  'Phone number must contain only digits': 'Telefon numarası yalnızca rakam içermeli.',
  'Phone number must be between 10 and 11 digits long': 'Telefon numarası 10 veya 11 haneli olmalı.',
  "Gender must be 'male' or 'female'": 'Cinsiyet seçimi geçersiz.',
};

const translate = (text) => {
  const clean = String(text).replace(/^Value error,\s*/, '');
  return TRANSLATIONS[clean] || clean;
};

/**
 * err.response.data.detail -> ekranda gösterilecek metin.
 * FastAPI doğrulama hatalarında detail bir dizi olabilir; React bunu doğrudan
 * gösteremez (sayfa çöker), bu yüzden metne çevrilir.
 */
export function toMessage(detail, fallback) {
  if (!detail) return fallback;
  if (Array.isArray(detail)) {
    const text = detail.map((d) => translate(d?.msg ?? '')).filter(Boolean).join(' ');
    return text || fallback;
  }
  if (typeof detail !== 'string') return fallback;
  return translate(detail);
}

// Veride şehirler ASCII yazılmış ("Istanbul"); ekranda Türkçe yazımla göster.
const CITY_LABELS = { Istanbul: 'İstanbul', Izmir: 'İzmir' };
export const cityLabel = (city) => CITY_LABELS[city] || city;

export const formatPrice = (amount) =>
  new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(amount);
