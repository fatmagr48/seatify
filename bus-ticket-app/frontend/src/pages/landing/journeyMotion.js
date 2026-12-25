import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { sceneStart } from './scenes';

gsap.registerPlugin(ScrollTrigger);

/*
 * Kaydırmaya bağlı yolculuk (yalnızca transform ve opacity canlandırılır).
 *
 * Nasıl çalışır:
 * - Tek bir zaman çizelgesi (timeline) var; birimi "vh kaydırma" (1 birim = ekran yüksekliğinin %1'i).
 * - ScrollTrigger bu çizelgeyi sayfanın kaydırma konumuna bağlar (scrub): aşağı kaydırdıkça ileri,
 *   yukarı çıkınca geri sarar. Kaydırmanın kendisine dokunulmaz (pin, snap, scroll engelleme yok);
 *   sahnenin yerinde durması CSS position: sticky ile olur.
 * - scrub: 0.5 -> çizelge kaydırma konumunu yarım saniyede yumuşakça yakalar.
 */
export function buildJourney(root, scenes) {
  const q = (name) => root.querySelector(`[data-layer="${name}"]`);
  const stage = root.querySelector('.sf-stage');
  const scenesEl = root.querySelector('.sf-scenes');
  const mobile = window.matchMedia('(max-width: 760px)').matches;

  const ctx = gsap.context(() => {
    const vh = () => window.innerHeight / 100;
    // kaydırma mesafesi (vh): sahne metinlerinin toplam boyu - yapışkan sahnenin boyu
    const totalVh = () => (scenesEl.offsetHeight - stage.offsetHeight) / vh();
    const stageH = () => stage.offsetHeight;

    const ROAD = sceneStart('road'); // 170
    const TURN = ROAD - 100; // kalkış -> yol geçişi başlar (70)
    const DASH = 260; // yol çizgisinin bir tekrar boyu (px, yolun kendi düzleminde)


    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: root,
        // sayfa en üstteyken (başlık çubuğunun hemen altı) ilerleme 0
        start: () => `top top+=${document.querySelector('.sf-header')?.offsetHeight || 0}`,
        end: () => `+=${totalVh() * vh()}`,
        scrub: 0.5,
        invalidateOnRefresh: true,
      },
    });

    // ── Sahne 1: kalkış. Bulutlar ve tepeler farklı hızlarda kayar (paralaks) ──
    tl.to(root.querySelectorAll('.sf-cloud[data-depth="far"]'), { yPercent: -60, duration: ROAD }, 0)
      .to(root.querySelectorAll('.sf-cloud[data-depth="near"]'), { yPercent: -260, xPercent: 20, duration: ROAD }, 0)
      .to(q('hill-near'), { yPercent: 12, duration: TURN }, 0)
      .to(q('hill-mid'), { yPercent: 5, duration: TURN }, 0)
      .to(q('bus'), { y: () => -stageH() * 0.03, scale: 1.03, duration: TURN }, 0);

    // ── Geçiş: tepeler aşağı açılır, altından yol görünür, otobüs küçülüp yola iner ──
    tl.to(q('hill-near'), { yPercent: 130, duration: 70 }, TURN)
      .to(q('hill-mid'), { yPercent: 110, duration: 90 }, TURN)
      .fromTo(q('road'), { opacity: 0 }, { opacity: 1, duration: 50 }, TURN + 30)
      .to(q('bus'), {
        y: () => stageH() * 0.2,
        scale: mobile ? 0.62 : 0.5,
        duration: 100,
        ease: 'power1.inOut',
      }, TURN)
      .to(q('bus-shadow'), { opacity: 0.75, duration: 100 }, TURN)
      .to(q('sky-mint'), { opacity: 1, duration: 120 }, TURN + 40);

    // ── Sahne 2: yol. Şerit çizgileri altımızdan akar, otobüs hafifçe sallanır ──
    // Son sahnenin görünen aralığı: sahne boyu - yapışkan sahnenin boyu
    const last = scenes[scenes.length - 1].id === 'road';
    const roadSpan = last ? totalVh() - ROAD : scenes.find((s) => s.id === 'road').vh;
    tl.fromTo(q('dashes'), { y: 0 }, { y: DASH * 16, duration: roadSpan + 20 }, ROAD - 20)
      .to(q('bus-body'), {
        keyframes: { rotation: [0, 1.2, 0, -1.2, 0], y: [0, -3, 0, -3, 0] },
        duration: 46,
        repeat: Math.max(0, Math.floor(roadSpan / 46) - 1),
      }, ROAD);

    // Şehir tabelaları ufuktan yaklaşır, yanımızdan geçer
    const signs = [...root.querySelectorAll('.sf-sign')].slice(0, mobile ? 4 : 6);
    const PASS = 120; // bir tabelanın ufuktan geçip gitmesi (vh)
    const gap = signs.length > 1 ? (roadSpan + 10 - PASS) / (signs.length - 1) : 0;
    signs.forEach((sign, i) => {
      const at = ROAD - 20 + i * gap;
      tl.fromTo(sign, { z: -2400, opacity: 0 }, { z: 420, duration: PASS }, at)
        .to(sign, { opacity: 1, duration: 20 }, at)
        .to(sign, { opacity: 0, duration: 14 }, at + PASS - 14);
    });

    // çizelgenin toplam süresi = kaydırma mesafesi (vh); böylece birimler birebir eşleşir
    tl.to({}, { duration: 0 }, Math.max(totalVh(), tl.duration()));
  }, root);

  return () => ctx.revert();
}
