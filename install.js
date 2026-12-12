const installButton = document.getElementById('installApp');
const help = document.getElementById('installHelp');
let installPrompt;
const nativeApp = window.Capacitor?.isNativePlatform?.() === true;

function installed() {
  return nativeApp || window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
}

installButton.hidden = installed() || location.protocol === 'file:';
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installPrompt = event;
});
window.addEventListener('appinstalled', () => {
  installButton.hidden = true;
  help.close();
});

installButton.onclick = async () => {
  if (installPrompt) {
    const prompt = installPrompt;
    installPrompt = null;
    try {
      await prompt.prompt();
      return;
    } catch {
      // Browser menus also support installation when the prompt expires.
    }
  }
  help.showModal();
};

if (!nativeApp && 'serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./service-worker.js').catch(() => {
    document.getElementById('offlineNotice').hidden = false;
  });
}
