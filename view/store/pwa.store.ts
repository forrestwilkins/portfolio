import { create } from 'zustand';

interface InstallPrompt extends Event {
  prompt(): Promise<void>;
}

interface PwaState {
  online: boolean;
  installed: boolean;
  installPrompt: InstallPrompt | null;
  update: ServiceWorker | null;
}

export const usePwaStore = create<PwaState>(() => ({
  online: navigator.onLine,
  installed: false,
  installPrompt: null,
  update: null,
}));

const set = usePwaStore.setState;

window.addEventListener('online', () => set({ online: true }));
window.addEventListener('offline', () => set({ online: false }));
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  set({ installPrompt: event as InstallPrompt, installed: false });
});
window.addEventListener('appinstalled', () =>
  set({ installPrompt: null, installed: true }),
);

export const install = async () => {
  const { installPrompt } = usePwaStore.getState();
  set({ installPrompt: null });
  await installPrompt?.prompt();
};

export const applyUpdate = () => {
  const { update } = usePwaStore.getState();
  if (!update) return;
  navigator.serviceWorker.addEventListener(
    'controllerchange',
    () => location.reload(),
    { once: true },
  );
  update.postMessage({ type: 'SKIP_WAITING' });
};

const watchUpdates = (registration: ServiceWorkerRegistration) => {
  const sync = () => {
    registration.installing?.addEventListener('statechange', sync);
    registration.waiting?.addEventListener('statechange', sync);
    set({
      update:
        registration.active && registration.waiting?.state === 'installed'
          ? registration.waiting
          : null,
    });
  };
  registration.addEventListener('updatefound', sync);
  sync();

  let checked = Date.now();
  document.addEventListener('visibilitychange', () => {
    if (
      document.hidden ||
      !navigator.onLine ||
      Date.now() - checked < 30 * 60 * 1000
    )
      return;
    checked = Date.now();
    void registration.update().catch(() => undefined);
  });
};

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  void navigator.serviceWorker
    .register('/sw.js', { updateViaCache: 'none' })
    .then(watchUpdates)
    .catch((error) => console.warn('Offline mode unavailable', error));
}
