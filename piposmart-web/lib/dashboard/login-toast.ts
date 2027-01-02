const KEY = "pipo_login_toast_v1";
const MAX_AGE_MS = 60_000;

/** Ditandai saat login berhasil, dibaca sekali oleh LoginToast setelah dashboard terbuka. */
export function markLoginSuccess() {
  try {
    window.sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    // Penyimpanan diblokir browser: login tetap jalan, hanya toast yang tidak tampil.
  }
}

export function takeLoginSuccess(): boolean {
  try {
    const at = Number(window.sessionStorage.getItem(KEY));
    window.sessionStorage.removeItem(KEY);
    return at > 0 && Date.now() - at < MAX_AGE_MS;
  } catch {
    return false;
  }
}
