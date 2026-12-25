/**
 * Etiketli açılır liste. Tarayıcının okunu gizleyip CSS ile ince bir ok çizer.
 * Seçenekler children olarak verilir: <Select ...><option /></Select>
 */
export default function Select({ id, label, size = 'md', className = '', children, ...rest }) {
  const selectClass = `sf-input${size === 'lg' ? ' sf-input--lg' : ''}`;
  return (
    <div className={`sf-field ${className}`.trim()}>
      <label className="sf-label" htmlFor={id}>{label}</label>
      <span className="sf-select">
        <select id={id} className={selectClass} {...rest}>
          {children}
        </select>
      </span>
    </div>
  );
}
