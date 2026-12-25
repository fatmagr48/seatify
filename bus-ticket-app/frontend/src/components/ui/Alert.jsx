/** Sayfa içi hata kutusu. Ekran okuyucu hemen okur (role="alert"). */
export default function Alert({ id, title = 'Error', children, className = '' }) {
  return (
    <div id={id} className={`sf-alert ${className}`.trim()} role="alert">
      <span className="sf-alert__label">{title}</span>
      <p>{children}</p>
    </div>
  );
}
