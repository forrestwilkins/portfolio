const browserName = (agent: string) => {
  if (/Edg(?:A|iOS)?\//.test(agent)) return 'Edge';
  if (/Firefox\/|FxiOS\//.test(agent)) return 'Firefox';
  if (/OPR\/|OPiOS\/|SamsungBrowser\/|; wv\)/.test(agent)) return null;
  if (/CriOS\/|Chrome\//.test(agent)) return 'Chrome';
  if (/Version\/.+Safari\//.test(agent)) return 'Safari';
  return null;
};

export const installInstructions = (iOS: boolean) => {
  if (!window.isSecureContext) {
    return 'Open this site over HTTPS to install the app.';
  }

  const agent = navigator.userAgent;
  const browser = browserName(agent);
  if (iOS) {
    if (browser === 'Chrome') {
      return 'In Chrome, tap Share on the right of the address bar, then choose Add to Home Screen and tap Add.';
    }
    const share = browser ? `In ${browser}, tap Share` : 'Tap Share';
    return `${share}, choose Add to Home Screen, then tap Add. If you see Open as Web App, leave it on.`;
  }

  if (/Android/.test(agent)) {
    if (browser === 'Chrome') {
      return 'In Chrome, open the ⋮ menu, tap Add to Home screen, then choose Install if available.';
    }
    return 'Open the browser menu and look for Install or Add to Home screen.';
  }

  if (browser === 'Safari' && /Macintosh/.test(agent)) {
    return 'In Safari, choose File → Add to Dock, then click Add.';
  }
  if (browser === 'Chrome') {
    return 'In Chrome, open ⋮ → Cast, save, and share → Install page as app. If the option is missing, check whether the app is already installed.';
  }
  return 'Look for an install icon in the address bar or an installation option in your browser menu. If neither appears, this browser may not support installation.';
};
