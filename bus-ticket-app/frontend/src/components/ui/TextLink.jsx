import { Link } from 'react-router-dom';

/**
 * Altı çizili metin bağlantısı.
 * - to verilirse sayfa değiştirir (<Link>).
 * - onClick ile verilirse aynı görünümde bir <button> olur (ör. "Show all").
 */
export default function TextLink({ to, className = '', children, ...rest }) {
  const classes = `sf-link ${className}`.trim();
  if (to) {
    return <Link to={to} className={classes} {...rest}>{children}</Link>;
  }
  return <button type="button" className={classes} {...rest}>{children}</button>;
}
