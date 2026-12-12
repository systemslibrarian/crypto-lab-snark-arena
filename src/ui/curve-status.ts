/** Dismiss the dated copy for this page view; its sources remain in Further reading. */
export function initCurveStatus() {
  const notice = document.getElementById('curve-status-2026-12');
  const dismiss = document.getElementById('curve-status-dismiss');
  dismiss?.addEventListener('click', () => {
    if (notice) notice.hidden = true;
    document.querySelector<HTMLAnchorElement>('#toc a')?.focus();
  });
}
