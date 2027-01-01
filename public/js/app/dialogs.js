export const $ = selector => document.querySelector(selector);
export const dialog = $('#dialog');
export const content = $('#dialog-content');
let noticeTimer;

export function notify(message, persist = false) {
  const node = $('#notice');
  clearTimeout(noticeTimer);
  node.textContent = message;
  node.hidden = false;
  if (!persist) noticeTimer = setTimeout(() => { node.hidden = true; }, 3600);
}

export function modal(html) {
  content.innerHTML = html;
  if (!dialog.open) dialog.showModal();
  return content;
}

export function bindDialog(isBusy) {
  $('#dialog-close').onclick = () => dialog.close();
  dialog.addEventListener('cancel', event => { if (isBusy()) event.preventDefault(); });
  dialog.addEventListener('click', event => {
    if (isBusy()) return;
    if (event.target === dialog || event.target.closest('[data-dismiss]')) dialog.close();
  });
}
