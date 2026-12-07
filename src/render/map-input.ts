interface Gesture {
  x: number;
  y: number;
  startX: number;
  startY: number;
  moved: boolean;
}

interface MapInput {
  pan: (deltaX: number, deltaY: number) => void;
  zoom: (factor: number) => void;
  reset: () => void;
  pick: (event: PointerEvent) => boolean;
}

export function bindMapInput(canvas: HTMLCanvasElement, viewport: HTMLElement, input: MapInput): void {
  const gestures = new Map<number, Gesture>();

  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || gestures.size >= 2) return;
    viewport.focus({ preventScroll: true });
    const first = gestures.values().next().value;
    if (first) first.moved = true;
    gestures.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
      startX: event.clientX,
      startY: event.clientY,
      moved: !!first,
    });
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener('pointermove', (event) => {
    const gesture = gestures.get(event.pointerId);
    if (!gesture) {
      if (event.pointerType === 'mouse') canvas.style.cursor = input.pick(event) ? 'pointer' : 'grab';
      return;
    }

    const x = event.clientX;
    const y = event.clientY;
    const other = [...gestures.values()].find((candidate) => candidate !== gesture);
    if (other) {
      const previousDistance = Math.hypot(gesture.x - other.x, gesture.y - other.y);
      const nextDistance = Math.hypot(x - other.x, y - other.y);
      if (previousDistance > 5 && nextDistance > 5) input.zoom(previousDistance / nextDistance);
      input.pan((x - gesture.x) / 2, (y - gesture.y) / 2);
    } else if (gesture.moved) {
      input.pan(x - gesture.x, y - gesture.y);
    } else if (Math.hypot(x - gesture.startX, y - gesture.startY) > 5) {
      gesture.moved = true;
      canvas.style.cursor = 'grabbing';
      input.pan(x - gesture.startX, y - gesture.startY);
    }
    gesture.x = x;
    gesture.y = y;
  });

  canvas.addEventListener('pointerup', (event) => {
    const gesture = gestures.get(event.pointerId);
    gestures.delete(event.pointerId);
    if (gesture && !gesture.moved && Math.hypot(event.clientX - gesture.startX, event.clientY - gesture.startY) <= 5) {
      input.pick(event);
    }
    canvas.style.cursor = 'grab';
  });
  const cancel = (event: PointerEvent) => {
    gestures.delete(event.pointerId);
    canvas.style.cursor = 'grab';
  };
  canvas.addEventListener('pointercancel', cancel);
  canvas.addEventListener('lostpointercapture', cancel);

  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    const multiplier = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16
      : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? viewport.clientHeight : 1;
    const pixels = Math.max(-180, Math.min(180, event.deltaY * multiplier));
    input.zoom(Math.exp(pixels * 0.0025));
  }, { passive: false });

  viewport.addEventListener('keydown', (event) => {
    if (event.target !== viewport) return;
    const step = Math.min(viewport.clientWidth, viewport.clientHeight) * 0.12;
    switch (event.key) {
      case '+': case '=': input.zoom(0.65); break;
      case '-': input.zoom(1 / 0.65); break;
      case 'Home': input.reset(); break;
      case 'ArrowLeft': input.pan(-step, 0); break;
      case 'ArrowRight': input.pan(step, 0); break;
      case 'ArrowUp': input.pan(0, -step); break;
      case 'ArrowDown': input.pan(0, step); break;
      default: return;
    }
    event.preventDefault();
  });
}
