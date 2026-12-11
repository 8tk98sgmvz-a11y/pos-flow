const OPEN = 'pos-drawer-open';
const CLOSE = 'pos-drawer-close';

function liberarBody() {
  if (typeof document === 'undefined') return;
  document.body.style.overflow = '';
  document.documentElement.style.overflow = '';
}

export function openDrawer() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(OPEN));
}

export function closeDrawer() {
  if (typeof window === 'undefined') return;
  liberarBody();
  window.dispatchEvent(new Event(CLOSE));
}

export function onDrawerOpen(cb: () => void) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(OPEN, cb);
  return () => window.removeEventListener(OPEN, cb);
}

export function onDrawerClose(cb: () => void) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(CLOSE, cb);
  return () => window.removeEventListener(CLOSE, cb);
}
