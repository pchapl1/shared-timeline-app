import type { Memory } from '@/types/memory';

import { getMemoryImage } from './getMemoryImage';

export type HeroMemory = {
  memory: Memory;
  kind: 'onThisDay' | 'latest';
};

function parseDate(value: string) {
  // memory_date is "YYYY-MM-DD"; read it as a local date.
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1);
}

// The home screen's big photo: a memory from this day in an earlier year
// if there is one, else the newest memory that has a photo.
export function pickHeroMemory(
  memories: Memory[],
  today = new Date()
): HeroMemory | null {
  const withPhotos = memories.filter((memory) => getMemoryImage(memory));

  const onThisDay = withPhotos
    .filter((memory) => {
      const date = parseDate(memory.memory_date);
      return (
        date.getMonth() === today.getMonth() &&
        date.getDate() === today.getDate() &&
        date.getFullYear() < today.getFullYear()
      );
    })
    .sort((a, b) => a.memory_date.localeCompare(b.memory_date));

  if (onThisDay.length) {
    return { memory: onThisDay[0], kind: 'onThisDay' };
  }

  const latest = [...withPhotos].sort((a, b) =>
    b.memory_date.localeCompare(a.memory_date)
  )[0];

  return latest ? { memory: latest, kind: 'latest' } : null;
}

export function memoryYear(memory: Memory) {
  return memory.memory_date.slice(0, 4);
}
