type Adapter = { get: (key: string) => string | null; set: (key: string, value: string) => void; remove: (key: string) => void };

declare global {
    interface Window {
        __solvStorage?: Adapter;
    }
}

const memory = new Map<string, string>();
const injected = typeof window === 'undefined' ? undefined : window.__solvStorage;
export const persistent = Boolean(injected);

export const storage: Adapter = injected ?? {
    get: (key) => (memory.has(key) ? memory.get(key)! : null),
    set: (key, value) => { memory.set(key, value); },
    remove: (key) => { memory.delete(key); },
};

export function readJson<T>(key: string, fallback: T): T {
    const raw = storage.get(key);
    if (!raw) return fallback;
    try {
        return JSON.parse(raw) as T;
    } catch {
        return fallback;
    }
}

export function writeJson(key: string, value: unknown): void {
    storage.set(key, JSON.stringify(value));
}
