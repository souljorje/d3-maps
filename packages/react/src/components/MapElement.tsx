'use client'

import type { MapElementProps as CoreMapElementProps } from '@d3-maps/core'
import type {
  CSSProperties,
  DOMAttributes,
  ReactElement,
  ReactNode,
  SVGProps,
} from 'react'

import { use } from 'react'

import { useInteraction } from '../hooks/useInteraction'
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
    ...elementProps
  } = props
  const { style: interactionStyle, ...events } = useInteraction<Element>({
    styles,
    ...elementProps,
  })
  const insideZoom = use(MapZoomContextValue)
  const elementEvents: DOMAttributes<Element> = elementProps
  // React captures these events before D3 stops them at the SVG.
  const zoomEvents = insideZoom
    ? {
        onMouseDown: undefined,
        onDoubleClick: undefined,
        onTouchStart: undefined,
        onTouchMove: undefined,
        onTouchEnd: undefined,
        onTouchCancel: undefined,
        onMouseDownCapture: composeHandlers(elementEvents.onMouseDownCapture, events.onMouseDown),
        onDoubleClickCapture: composeHandlers(elementEvents.onDoubleClickCapture, elementEvents.onDoubleClick),
        onTouchStartCapture: composeHandlers(elementEvents.onTouchStartCapture, elementEvents.onTouchStart),
        onTouchMoveCapture: composeHandlers(elementEvents.onTouchMoveCapture, elementEvents.onTouchMove),
        onTouchEndCapture: composeHandlers(elementEvents.onTouchEndCapture, elementEvents.onTouchEnd),
        onTouchCancelCapture: composeHandlers(elementEvents.onTouchCancelCapture, elementEvents.onTouchCancel),
      }
    : undefined
  const style = {
    ...baseStyle,
    ...interactionStyle,
  }

  if (tag === 'g') {
    return (
      <g
        {...elementProps as MapElementGroupProps}
        style={style}
        {...events}
        {...zoomEvents}
      />
    )
  }

  return (
    <path
      {...elementProps as MapElementPathProps}
      style={style}
      {...events}
      {...zoomEvents}
    />
  )
}

function composeHandlers<T>(
  capture?: (event: T) => void,
  handler?: (event: T) => void,
): ((event: T) => void) | undefined {
  if (!capture || !handler) return capture ?? handler
  return (event) => {
    capture(event)
    handler(event)
  }
}
