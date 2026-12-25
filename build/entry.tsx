// Deploy entry: gives the app a browser-storage adapter, then boots it.
const adapter = {
    get(key: string): string | null {
        try {
            return window.localStorage.getItem(key);
        } catch {
            return null;
        }
    },
    set(key: string, value: string): void {
        try {
            window.localStorage.setItem(key, value);
        } catch {
            // Storage full or blocked: the app keeps its in-memory copy.
        }
    },
    remove(key: string): void {
        try {
            window.localStorage.removeItem(key);
        } catch {
            // Ignore.
        }
    },
};

(window as unknown as { __solvStorage?: typeof adapter }).__solvStorage = adapter;

import('../solv-file/src/main');
