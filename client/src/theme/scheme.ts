// Switching between palettes (dark, light, and the four "Follow the sun" looks).
//
// `colors` is one object whose values are swapped in place. Style files wrap
// their StyleSheet in `themed(() => StyleSheet.create({...}))`: the result is
// rebuilt the first time it's read after a switch. ThemeProvider remounts the
// screens on a switch so every one renders again with the new values.

import { colors, darkColors, lightColors, sunPalettes, type ThemeColors } from './colors';

export type PaletteId = 'dark' | 'light' | 'morning' | 'day' | 'evening' | 'night';
export type Scheme = 'dark' | 'light';

const PALETTES: Record<PaletteId, ThemeColors> = {
  dark: darkColors,
  light: lightColors,
  ...sunPalettes,
};

const LIGHT_PALETTES: PaletteId[] = ['light', 'morning', 'day'];

let current: PaletteId = 'dark';
let version = 0;

export function getPalette(): PaletteId {
  return current;
}

// Whether the current palette is light (dark status bar, light native pickers).
export function schemeOf(id: PaletteId): Scheme {
  return LIGHT_PALETTES.includes(id) ? 'light' : 'dark';
}

export function getThemeVersion(): number {
  return version;
}

// Returns true when the palette actually changed.
export function applyPalette(next: PaletteId): boolean {
  if (next === current) return false;
  Object.assign(colors, PALETTES[next]);
  current = next;
  version += 1;
  return true;
}

// Wrap a style factory so it follows the current palette. Use it for anything
// built from `colors` outside a component (StyleSheets, lookup tables).
export function themed<T extends object>(factory: () => T): T {
  let cache: T | null = null;
  let cacheVersion = -1;
  const get = (): T => {
    if (cache === null || cacheVersion !== version) {
      cache = factory();
      cacheVersion = version;
    }
    return cache;
  };
  return new Proxy({} as T, {
    get: (_t, key) => (get() as any)[key],
    has: (_t, key) => key in get(),
    ownKeys: () => Reflect.ownKeys(get()),
    getOwnPropertyDescriptor: (_t, key) => {
      const d = Object.getOwnPropertyDescriptor(get(), key);
      return d ? { ...d, configurable: true } : undefined;
    },
  });
}
