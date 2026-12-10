import type { Memory } from '@/types/memory';
import type { Trip } from '@/types/trip';

export type TimelineItem =
  | { kind: 'memory'; key: string; date: string; memory: Memory }
  | { kind: 'trip'; key: string; date: string; trip: Trip; memories: Memory[] };

export type TimelineMonth = {
  monthKey: string;
  monthLabel: string;
  items: TimelineItem[];
};
