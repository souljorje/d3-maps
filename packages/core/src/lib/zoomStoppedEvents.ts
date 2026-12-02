const stoppedEvents = ['mousedown', 'dblclick', 'touchstart', 'touchmove', 'touchend', 'touchcancel'] as const
type ZoomStoppedEvent = typeof stoppedEvents[number]
/** @inline */
type ZoomStoppedHandlers = { [K in ZoomStoppedEvent]?: (event: GlobalEventHandlersEventMap[K]) => void }

/** Binds handlers below the SVG, where D3 stops these events from bubbling. */
export function bindZoomStoppedEvents(node: SVGElement, handlers: ZoomStoppedHandlers): () => void {
  const bind = <K extends ZoomStoppedEvent>(type: K) => {
    const handler = handlers[type]
    if (!handler) return () => {}
    node.addEventListener(type, handler)
    return () => node.removeEventListener(type, handler)
  }
  const cleanups = stoppedEvents.map(bind)
  return () => cleanups.forEach((cleanup) => cleanup())
}
