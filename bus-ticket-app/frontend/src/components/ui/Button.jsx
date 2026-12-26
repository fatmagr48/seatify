import { Link } from 'react-router-dom';

/**
 * Ortak buton.
 * - variant: 'primary' (koyu dolgu) | 'ghost' (çerçeve)
 * - to verilirse react-router <Link> olarak çizilir (yönlendirme), yoksa <button>.
 * - busy: bekleme çizgisini gösterir; arrow: sağdaki oku gösterir.
 * Renkler ve font styles/seatify.css içindeki değişkenlerden gelir.
 */
export default function Button({
  to,
  variant = 'primary',
  block = false,
  arrow = true,
  busy = false,
  className = '',
  children,
  ...rest
}) {
  const classes = [
    'sf-button',
    variant === 'ghost' && 'sf-button--ghost',
    block && 'sf-button--block',
    className,
  ].filter(Boolean).join(' ');

  const content = (
    <>
      <span>{children}</span>
      {busy && <span className="sf-busy" aria-hidden="true" />}
      {!busy && arrow && <span className="sf-button__arrow" aria-hidden="true">→</span>}
    </>
  );

  if (to) {
    return <Link to={to} className={classes} {...rest}>{content}</Link>;
  }
  return <button type="button" className={classes} {...rest}>{content}</button>;
}
