/** The board every screen was drawn on. */
const W = 390
const H = 844

export interface Fit {
  /** One drawing-board pixel, for pictures and gaps. */
  unit: number
  /** The same for words, which never shrink below what is readable. */
  type: number
  /** How wide the words and buttons are. Phones use the full width. */
  column: number
  /** How far a full-screen picture is blown up. */
  cover: number
  /** Too low for everything on Home at its usual size. */
  short: boolean
}

/**
 * Fits the board to any screen, from a small phone to an unfolded one or a
 * tablet. Nothing is ever left empty: a picture covers the height, grows a
 * little to reach the sides, and past that it runs on (see Sides in ui.tsx).
 */
export function fit(width: number, height: number): Fit {
  const tall = height / H
  const unit = Math.min(width / W, tall)
  const phone = width <= 500
  const column = phone ? width : Math.min(width, Math.max(440, unit * 470))
  const across = phone ? width / W : Math.min(column / W, unit * 1.2)
  const type = Math.min(Math.max(1.08, unit * 0.95), Math.max(0.84, (unit + across) / 2))
  return {
    unit,
    type,
    column,
    cover: Math.max(tall, Math.min(width / W, tall * (phone ? 1.25 : 1.06))),
    short: height < 770 * type,
  }
}
