/**
 * Etiketli metin alanı: üstte küçük gri etiket, altta değer ve 1px alt çizgi.
 * - size: 'md' | 'lg' (arama formundaki büyük değer)
 * - Kalan bütün özellikler (value, onChange, type, required, aria-*) <input>'a geçer.
 */
export default function Input({ id, label, size = 'md', className = '', ...rest }) {
  const inputClass = `sf-input${size === 'lg' ? ' sf-input--lg' : ''}`;
  return (
    <div className={`sf-field ${className}`.trim()}>
      <label className="sf-label" htmlFor={id}>{label}</label>
      <input id={id} className={inputClass} {...rest} />
    </div>
  );
}
