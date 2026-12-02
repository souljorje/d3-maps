'use client'

import type { MapElementProps as CoreMapElementProps } from '@d3-maps/core'
import type {
  CSSProperties,
  ReactElement,
  MouseEvent as ReactMouseEvent,
  ReactNode,
  TouchEvent as ReactTouchEvent,
  Ref,
  SVGProps,
} from 'react'

import { bindZoomStoppedEvents } from '@d3-maps/core'
import { use, useCallback } from 'react'

import { useInteraction } from '../hooks/useInteraction'
import { useLatest } from '../hooks/useLatest'
import { MapZoomContextValue } from '../hooks/useMapZoom'

type MapElementBaseProps = CoreMapElementProps<CSSProperties>

interface MapElementPathProps
  extends Omit<SVGProps<SVGPathElement>, 'children' | 'd'>,
  MapElementBaseProps {
  tag?: 'path'
  d?: string
}

interface MapElementGroupProps
  extends SVGProps<SVGGElement>,
  MapElementBaseProps {
  tag: 'g'
  children?: ReactNode
}

export type MapElementProps = MapElementPathProps | MapElementGroupProps

export function MapElement(props: MapElementProps): ReactElement {
  const {
    tag = 'path',
    styles,
    style: baseStyle,
    ref,
    onDoubleClick,
    onTouchStart,
    onTouchMove,
    onTouchEnd,
    onTouchCancel,
    ...elementProps
  } = props
  const { style: interactionStyle, onMouseDown, ...events } = useInteraction<Element>({
    styles,
    ...elementProps,
  })
  const insideZoom = use(MapZoomContextValue)
  const stoppedEvents = { onMouseDown, onDoubleClick, onTouchStart, onTouchMove, onTouchEnd, onTouchCancel }
  const handlers = useLatest<Pick<SVGProps<SVGElement>, keyof typeof stoppedEvents>>(stoppedEvents)
  const forwardedRef: Ref<SVGElement> | undefined = ref
  const zoomRef = useCallback((node: SVGElement | null) => {
    if (!node) return
    const unbind = bindZoomStoppedEvents(node, {
      mousedown: (event) => handlers.current.onMouseDown?.(forwardEvent(event)),
      dblclick: (event) => handlers.current.onDoubleClick?.(forwardEvent(event)),
      touchstart: (event) => handlers.current.onTouchStart?.(forwardEvent(event)),
      touchmove: (event) => handlers.current.onTouchMove?.(forwardEvent(event)),
      touchend: (event) => handlers.current.onTouchEnd?.(forwardEvent(event)),
      touchcancel: (event) => handlers.current.onTouchCancel?.(forwardEvent(event)),
    })
    const release = typeof forwardedRef === 'function' ? forwardedRef(node) : undefined
    if (forwardedRef && typeof forwardedRef !== 'function') forwardedRef.current = node
    return () => {
      unbind()
      if (release) release()
      else if (typeof forwardedRef === 'function') forwardedRef(null)
      else if (forwardedRef) forwardedRef.current = null
    }
  }, [forwardedRef, handlers])
  const style = {
    ...baseStyle,
    ...interactionStyle,
  }

  if (tag === 'g') {
    return (
      <g
        {...elementProps as MapElementGroupProps}
        {...(insideZoom ? {} : stoppedEvents)}
        ref={insideZoom ? zoomRef : ref as Ref<SVGGElement>}
        style={style}
        {...events}
      />
    )
  }

  return (
    <path
      {...elementProps as MapElementPathProps}
      {...(insideZoom ? {} : stoppedEvents)}
      ref={insideZoom ? zoomRef : ref as Ref<SVGPathElement>}
      style={style}
      {...events}
    />
  )
}

// Keep React's event interface while handling the native event before it reaches D3.
function forwardEvent(event: MouseEvent): ReactMouseEvent<SVGElement>
function forwardEvent(event: TouchEvent): ReactTouchEvent<SVGElement>
function forwardEvent(event: MouseEvent | TouchEvent): ReactMouseEvent<SVGElement> | ReactTouchEvent<SVGElement> {
  const synthetic = {
    nativeEvent: event,
    isDefaultPrevented: () => event.defaultPrevented,
    isPropagationStopped: () => event.cancelBubble,
    persist: () => {},
  }
  return new Proxy(event, {
    get(target, key) {
      if (Object.hasOwn(synthetic, key)) return synthetic[key as keyof typeof synthetic]
      const value = Reflect.get(target, key)
      if (key === 'getModifierState' && !value) {
        const modifiers: Record<string, boolean> = {
          Alt: target.altKey,
          Control: target.ctrlKey,
          Meta: target.metaKey,
          Shift: target.shiftKey,
        }
        return (modifier: string) => modifiers[modifier] ?? false
      }
      return typeof value === 'function' ? value.bind(target) : value
    },
  }) as unknown as ReactMouseEvent<SVGElement> | ReactTouchEvent<SVGElement>
}
