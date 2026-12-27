let close: (() => void) | null = null

/** Whatever is open on top of a screen says here how it closes. Returns the way to take that back. */
export function sheetOpen(onClose: () => void) {
  close = onClose
  return () => {
    if (close === onClose) close = null
  }
}

/** The phone's back button closes what is on top before it leaves a screen. */
export function closeSheet() {
  if (!close) return false
  close()
  return true
}
