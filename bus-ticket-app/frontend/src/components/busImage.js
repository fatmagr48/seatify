/*
 * Otobüs görseli: TEK KAYNAK. Resim etiketleri ve giriş sayfasındaki parlama maskesi
 * yalnızca buradan okur.
 *
 * Görseller src/assets altında ve import ile alınır: Vite derlemede dosya adına içerik
 * özeti (hash) ekler (bus-3f9a1c.webp gibi). Görsel değişince adres de değişir; tarayıcı
 * önbellekteki eski görseli (ya da eski maskeyi) kullanamaz.
 *
 * Görseli değiştirirken: dosyayı aynı adla değiştir, width/height değerlerini güncelle.
 */
import busSrc from '../assets/images/bus.webp';
import busSmallSrc from '../assets/images/bus-sm.webp';

export const BUS_IMAGE = { src: busSrc, width: 1800, height: 1364 };
export const BUS_IMAGE_SMALL = { src: busSmallSrc, width: 320, height: 243 };
