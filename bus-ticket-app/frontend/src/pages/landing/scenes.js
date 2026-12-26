/*
 * Tanıtım sahneleri ve kaydırma uzunlukları (vh).
 * Bir sahnenin vh değeri, o sahnenin kaydırma mesafesidir; journeyMotion.js zaman
 * çizelgesini aynı birimle (1 birim = 1vh kaydırma) kurar.
 */
export const SCENES = [
  { id: 'depart', vh: 170 },
  { id: 'road', vh: 330 },
];

/** Sahnenin zaman çizelgesindeki başlangıcı (vh) */
export const sceneStart = (id) => {
  let at = 0;
  for (const s of SCENES) {
    if (s.id === id) return at;
    at += s.vh;
  }
  return at;
};
