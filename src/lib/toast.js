const styles = {
  success: 'background:#15803d',
  error: 'background:#b91c1c',
  warning: 'background:#b45309',
  info: 'background:#1d4ed8',
};

/** Show a short-lived toast message in the browser. */
export function showToast(message, type = 'success') {
  if (typeof document === 'undefined') return;

  const toast = document.createElement('div');
  toast.textContent = message;
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status');
  toast.style.cssText = [
    'position:fixed',
    'right:1rem',
    'top:1rem',
    'z-index:9999',
    'max-width:calc(100vw - 2rem)',
    'padding:.75rem 1rem',
    'border-radius:.75rem',
    'color:white',
    'font:500 .875rem/1.4 system-ui,sans-serif',
    'box-shadow:0 10px 25px rgba(0,0,0,.18)',
    styles[type],
  ].join(';');

  document.body.appendChild(toast);
  window.setTimeout(() => toast.remove(), 3500);
}
