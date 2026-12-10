// A short list you can reorder by dragging a row's handle. Rows share one
// height so the drop spot is simple to work out. Built on PanResponder, so
// it needs no extra native code.

import { useRef, useState, type ReactNode } from 'react';
import { Animated, PanResponder, View, type GestureResponderHandlers } from 'react-native';

type Props<T> = {
  items: T[];
  rowHeight: number;
  keyOf: (item: T) => number;
  renderRow: (item: T, handle: GestureResponderHandlers, dragging: boolean) => ReactNode;
  onReorder: (ids: number[]) => void;
};

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

export function DragList<T>({ items, rowHeight, keyOf, renderRow, onReorder }: Props<T>) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [target, setTarget] = useState<number | null>(null);
  const dy = useRef(new Animated.Value(0)).current;

  // Read inside the responder callbacks, which are made once per row.
  const live = useRef({ items, dragIndex, target, onReorder });
  live.current = { items, dragIndex, target, onReorder };

  const responders = useRef(new Map<number, ReturnType<typeof PanResponder.create>>());

  function responderFor(index: number) {
    const existing = responders.current.get(index);
    if (existing) return existing;

    const responder = PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      // Keep the drag even when the page wants to scroll.
      onPanResponderTerminationRequest: () => false,
      onShouldBlockNativeResponder: () => true,
      onPanResponderGrant: () => {
        dy.setValue(0);
        setDragIndex(index);
        setTarget(index);
      },
      onPanResponderMove: (_event, gesture) => {
        dy.setValue(gesture.dy);
        const count = live.current.items.length;
        const next = clamp(index + Math.round(gesture.dy / rowHeight), 0, count - 1);
        if (next !== live.current.target) setTarget(next);
      },
      onPanResponderRelease: () => finish(index),
      onPanResponderTerminate: () => finish(index),
    });

    responders.current.set(index, responder);
    return responder;
  }

  function finish(from: number) {
    const { items: current, target: to, onReorder: save } = live.current;
    setDragIndex(null);
    setTarget(null);
    dy.setValue(0);
    if (to == null || to === from) return;

    const ids = current.map(keyOf);
    const [moved] = ids.splice(from, 1);
    ids.splice(to, 0, moved);
    save(ids);
  }

  return (
    <View style={{ height: items.length * rowHeight }}>
      {items.map((item, index) => {
        const dragging = index === dragIndex;
        let shift = 0;
        if (dragIndex != null && target != null && !dragging) {
          if (dragIndex < target && index > dragIndex && index <= target) shift = -rowHeight;
          if (dragIndex > target && index < dragIndex && index >= target) shift = rowHeight;
        }

        return (
          <Animated.View
            key={keyOf(item)}
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              height: rowHeight,
              top: index * rowHeight,
              zIndex: dragging ? 10 : 1,
              elevation: dragging ? 10 : 0,
              transform: [{ translateY: dragging ? dy : shift }],
            }}
          >
            {renderRow(item, responderFor(index).panHandlers, dragging)}
          </Animated.View>
        );
      })}
    </View>
  );
}
