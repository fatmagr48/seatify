import { useMemo, useRef, useState } from 'react';
import { CheckIcon, CloseIcon } from './ui/Icon';

// 2+1 düzen: A ve B yan yana, C tekli (koridorun öbür tarafı)
const COLUMNS = ['A', 'B', 'C'];
const parseSeat = (seatNumber) => ({
  row: parseInt(seatNumber, 10),
  col: COLUMNS.indexOf(seatNumber.slice(-1)),
});

function describe(seat, isSelected, isRestricted) {
  if (isSelected) return { cls: 'is-selected', mark: <CheckIcon width={11} height={11} />, text: 'selected' };
  // Dolu: gri + çarpı; F / M harfi yan koltuk (cinsiyet) kuralı için gerekli
  if (seat.is_reserved) {
    const taken = (letter) => <><CloseIcon width={9} height={9} strokeWidth={2} />{letter}</>;
    return seat.gender === 'female'
      ? { cls: 'is-taken is-taken-female', mark: taken('F'), text: 'taken, female passenger' }
      : { cls: 'is-taken is-taken-male', mark: taken('M'), text: 'taken, male passenger' };
  }
  if (isRestricted) return { cls: 'is-restricted', mark: null, text: 'unavailable, the passenger next to it is of a different gender' };
  return { cls: '', mark: null, text: 'free' };
}

/**
 * Koltuk haritası.
 * Klavye: ok tuşlarıyla gezilir, Enter / Boşluk ile seçilir (yalnızca bir koltuk Tab sırasındadır).
 * onSelect yalnızca dolu OLMAYAN koltuklar için çağrılır (eski davranışla aynı).
 */
export default function SeatGrid({ seats, selectedSeat, isRestricted = () => false, onSelect, onInspect, label = 'Seat map' }) {
  const [focused, setFocused] = useState(null);
  const buttons = useRef({});

  const { rows, lookup } = useMemo(() => {
    const map = new Map();
    const rowSet = new Set();
    for (const s of seats) {
      const { row, col } = parseSeat(s.seat_number);
      map.set(`${row}:${col}`, s.seat_number);
      rowSet.add(row);
    }
    return { rows: [...rowSet].sort((a, b) => a - b), lookup: map };
  }, [seats]);

  const fallback = seats.find((s) => !s.is_reserved)?.seat_number ?? seats[0]?.seat_number;
  const active = (focused && lookup.size && seats.some((s) => s.seat_number === focused))
    ? focused
    : (selectedSeat ?? fallback);

  const focusSeat = (seatNumber) => {
    if (!seatNumber) return;
    setFocused(seatNumber);
    buttons.current[seatNumber]?.focus();
  };

  const findFrom = (seatNumber, dRow, dCol) => {
    const { row, col } = parseSeat(seatNumber);
    const rowIndex = rows.indexOf(row);
    if (dCol !== 0) {
      for (let c = col + dCol; c >= 0 && c < COLUMNS.length; c += dCol) {
        const hit = lookup.get(`${row}:${c}`);
        if (hit) return hit;
      }
      return null;
    }
    for (let r = rowIndex + dRow; r >= 0 && r < rows.length; r += dRow) {
      const hit = lookup.get(`${rows[r]}:${col}`);
      if (hit) return hit;
    }
    return null;
  };

  const onKeyDown = (e, seatNumber) => {
    const moves = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };
    if (moves[e.key]) {
      e.preventDefault();
      focusSeat(findFrom(seatNumber, ...moves[e.key]));
    } else if (e.key === 'Home') {
      e.preventDefault();
      focusSeat(seats[0]?.seat_number);
    } else if (e.key === 'End') {
      e.preventDefault();
      focusSeat(seats[seats.length - 1]?.seat_number);
    }
  };

  return (
    <div className="sf-coach">
    <CoachFront />
    <div className="sf-cabin" role="group" aria-label={label} aria-describedby="sf-cabin-help">
      <p id="sf-cabin-help" className="sf-visually-hidden">
        Use the arrow keys to move between seats. Press Enter or Space to select.
      </p>

      {rows.map((row, i) => (
        COLUMNS.map((letter, colIndex) => {
          const seatNumber = lookup.get(`${row}:${colIndex}`);
          const cells = [];
          if (colIndex === 2) {
            cells.push(
              <span key={`row-${row}`} className="sf-cabin__row" style={{ gridRow: i + 2 }} aria-hidden="true">
                {row}
              </span>,
            );
          }
          if (!seatNumber) return cells;
          const seat = seats.find((s) => s.seat_number === seatNumber);
          const selected = selectedSeat === seatNumber;
          const restricted = !seat.is_reserved && !selected && isRestricted(seatNumber);
          const state = describe(seat, selected, restricted);
          cells.push(
            <button
              key={seatNumber}
              ref={(el) => { buttons.current[seatNumber] = el; }}
              type="button"
              className={`sf-seat ${state.cls}`}
              style={{ gridColumn: colIndex === 2 ? 4 : colIndex + 1, gridRow: i + 2 }}
              tabIndex={seatNumber === active ? 0 : -1}
              aria-label={`Seat ${seatNumber}: ${state.text}`}
              aria-pressed={selected}
              aria-disabled={seat.is_reserved || restricted || undefined}
              onClick={() => !seat.is_reserved && onSelect(seat)}
              onFocus={() => { setFocused(seatNumber); onInspect?.(seat); }}
              onBlur={() => onInspect?.(null)}
              onMouseEnter={() => onInspect?.(seat)}
              onMouseLeave={() => onInspect?.(null)}
              onKeyDown={(e) => onKeyDown(e, seatNumber)}
            >
              <span>{seatNumber}</span>
              {state.mark && <span className="sf-seat__mark" aria-hidden="true">{state.mark}</span>}
            </button>,
          );
          return cells;
        })
      ))}
    </div>
    </div>
  );
}

/** Otobüsün önü (yukarıdan): ön cam çizgisi, direksiyon (solda) ve kapı (sağda). Süs. */
function CoachFront() {
  return (
    <div className="sf-coach__front" aria-hidden="true">
      <svg className="sf-coach__wheel" viewBox="0 0 32 32" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.5">
        <circle cx="16" cy="16" r="12" />
        <circle cx="16" cy="16" r="3" />
        <path d="M4.5 13.5h8.5M19 13.5h8.5M16 19v9" />
      </svg>
      <span className="sf-label">Front</span>
      <span className="sf-coach__door"><span className="sf-label">Door</span></span>
    </div>
  );
}

/** Lejant: her durum renk + şekil/simge ile */
export function SeatLegend({ showRestricted = true }) {
  return (
    <ul className="sf-legend" aria-label="Seat states">
      <li><span className="sf-seat" aria-hidden="true"><span>1A</span></span>Free</li>
      <li><span className="sf-seat is-selected is-static" aria-hidden="true"><CheckIcon width={11} height={11} /></span>Selected</li>
      <li><span className="sf-seat is-taken is-taken-female" aria-hidden="true"><span className="sf-seat__mark"><CloseIcon width={8} height={8} strokeWidth={2} />F</span></span>Taken, female</li>
      <li><span className="sf-seat is-taken is-taken-male" aria-hidden="true"><span className="sf-seat__mark"><CloseIcon width={8} height={8} strokeWidth={2} />M</span></span>Taken, male</li>
      {showRestricted && (
        <li><span className="sf-seat is-restricted" aria-hidden="true"><span>1B</span></span>Unavailable (gender rule)</li>
      )}
    </ul>
  );
}
