/**
 * Handlers returned by `createPointerDrag`, shaped for spreading onto a JSX
 * element.
 */
export interface PointerDragHandlers {
  onPointerDown: (event: PointerEvent) => void;
  onPointerMove: (event: PointerEvent) => void;
  onPointerLeave: (event: PointerEvent) => void;
  onPointerUp: (event: PointerEvent) => void;
  onPointerCancel: (event: PointerEvent) => void;
  onLostPointerCapture: (event: PointerEvent) => void;
}

/** Where the pressed pointer was when the drag started, in client coordinates */
export interface PointerDragStartPoint {
  x: number;
  y: number;
}

interface CreatePointerDragOptions {
  element: () => HTMLElement;
  accepts?: (event: PointerEvent) => boolean;
  start?: (event: PointerEvent) => void;
  move: (event: PointerEvent, startPoint: PointerDragStartPoint) => void;
  end?: (event: PointerEvent) => void;
}

/**
 * Single-active-pointer drag plumbing shared by draggable components: the
 * drag is armed on pointerdown, captured from the first move, and ended on
 * up, cancel, capture loss, or a leave that escaped capture.
 */
export const createPointerDrag = ({
  element,
  accepts,
  start,
  move,
  end
}: CreatePointerDragOptions): PointerDragHandlers => {
  let pointerId: number | undefined;
  let startX = 0;
  let startY = 0;

  const isDragPointer = (event: PointerEvent) => pointerId === event.pointerId;

  const endDrag = (event: PointerEvent) => {
    if (!isDragPointer(event)) {
      return;
    }
    pointerId = undefined;
    end?.(event);
  };

  return {
    onPointerDown: event => {
      if (accepts && !accepts(event)) {
        return;
      }
      ({ pointerId } = event);
      startX = event.clientX;
      startY = event.clientY;
      start?.(event);
    },
    onPointerMove: event => {
      if (!isDragPointer(event)) {
        return;
      }
      const target = element();
      if (!target.hasPointerCapture(event.pointerId)) {
        try {
          // Capture so that the drag keeps working after the pointer leaves
          // the element (capturing in onPointerDown would break clicking)
          target.setPointerCapture(event.pointerId);
        } catch {
          // not an active pointer
        }
      }
      move(event, { x: startX, y: startY });
    },
    onPointerLeave: event => {
      // End an armed drag that left without being captured: its pointerup
      // lands outside the element, so endDrag never runs. A captured drag
      // fires no pointerleave, and an ended drag is already cleared
      if (isDragPointer(event) && !element().hasPointerCapture(event.pointerId)) {
        endDrag(event);
      }
    },
    onPointerUp: endDrag,
    onPointerCancel: endDrag,
    onLostPointerCapture: event => {
      // End the drag only when the element's own capture is lost: a pressed
      // drag handle holding the browser's implicit touch capture also fires
      // this event when the first-move capture retargets the pointer to the
      // element, and it bubbles
      if (event.target === element()) {
        endDrag(event);
      }
    }
  };
};
