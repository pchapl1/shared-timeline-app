// Something shared into Timelines from another app (Chrome, Safari, Maps,
// Instagram) opens the app with an expo-sharing link. Send it to the screen
// that asks which trip it's for.

export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  try {
    if (new URL(path).hostname === 'expo-sharing') {
      return '/share';
    }
  } catch {
    // Not a full URL (a normal in-app path): leave it alone.
  }
  return path;
}
