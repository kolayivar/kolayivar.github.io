(() => {
  'use strict';
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}), { once: true });
  }

  let installEvent;
  const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  function addButton() {
    if (isStandalone() || document.getElementById('install-app')) return;
    const button = document.createElement('button');
    button.id = 'install-app'; button.className = 'install-app'; button.type = 'button';
    button.textContent = '📲 Kolayı Var’ı ana ekrana ekle';
    const anchor = document.querySelector('#today-tip');
    if (anchor) anchor.insertAdjacentElement('afterend', button);
    else document.querySelector('.daily-heading')?.append(button);
    button.hidden = !installEvent && !/iPhone|iPad|iPod/i.test(navigator.userAgent);
    button.addEventListener('click', async () => {
      if (!installEvent) {
        window.alert('Safari’de Paylaş düğmesine dokun, ardından “Ana Ekrana Ekle” seçeneğini seç.');
        return;
      }
      installEvent.prompt();
      await installEvent.userChoice;
      installEvent = null;
      button.hidden = true;
    });
  }
  document.addEventListener('DOMContentLoaded', addButton, { once: true });
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault(); installEvent = event;
    const button = document.getElementById('install-app');
    if (button) button.hidden = false;
  });
  window.addEventListener('appinstalled', () => {
    const button = document.getElementById('install-app');
    if (button) button.hidden = true;
  });
})();
