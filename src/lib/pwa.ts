// Install support: a real manifest plus a minimal service worker, and one
// quiet entry in the mobile menu that only shows when the browser offers an
// install prompt. Nothing nags, and it disappears once the app is installed.
type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

let deferred: InstallEvent | null = null;
const listeners = new Set<(value: boolean) => void>();

export function isStandalone(): boolean {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(display-mode: standalone)').matches || (window.navigator as unknown as { standalone?: boolean }).standalone === true;
}

function notify(): void {
    const value = canInstall();
    listeners.forEach((listener) => listener(value));
}

export function canInstall(): boolean {
    return !!deferred && !isStandalone();
}

export function onInstallChange(listener: (value: boolean) => void): () => void {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
}

export async function promptInstall(): Promise<void> {
    if (!deferred) return;
    const event = deferred;
    deferred = null;
    await event.prompt();
    await event.userChoice;
    notify();
}

export function initPwa(): void {
    if (typeof window === 'undefined') return;
    if ('serviceWorker' in navigator) {
        const register = () => { navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(() => { /* offline support is optional */ }); };
        if (document.readyState === 'complete') register();
        else window.addEventListener('load', register);
    }
    if ('serviceWorker' in navigator) {
        let reloading = false;
        navigator.serviceWorker.addEventListener('controllerchange', () => {
            if (reloading) return;
            reloading = true;
            window.location.reload();
        });
    }
    window.addEventListener('beforeinstallprompt', (event) => {
        event.preventDefault();
        deferred = event as InstallEvent;
        notify();
    });
    window.addEventListener('appinstalled', () => {
        deferred = null;
        notify();
    });
}
