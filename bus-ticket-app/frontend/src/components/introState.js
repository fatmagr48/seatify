// Yükleme ekranının oturum başına bir kez gösterilmesi için ortak yardımcılar
export const INTRO_STORAGE_KEY = 'seatify:intro-seen';

export function prefersReducedMotion() {
  return typeof window !== 'undefined'
    && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

/**
 * Yükleme ekranı gösterilmeli mi?
 * - Bu oturumda daha önce gösterildiyse: hayır
 * - Kullanıcı hareket azaltmayı seçtiyse: hayır (animasyon tamamen kapalı)
 */
export function shouldShowIntro() {
  try {
    if (sessionStorage.getItem(INTRO_STORAGE_KEY)) return false;
    if (prefersReducedMotion()) {
      sessionStorage.setItem(INTRO_STORAGE_KEY, '1');
      return false;
    }
    return true;
  } catch {
    // sessionStorage kapalıysa hiç gösterme
    return false;
  }
}

export function markIntroSeen() {
  try { sessionStorage.setItem(INTRO_STORAGE_KEY, '1'); } catch { /* yok say */ }
}
