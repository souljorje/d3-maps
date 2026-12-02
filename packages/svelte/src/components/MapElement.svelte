<script lang='ts'>
  import type { InteractionController, InteractionState } from '@d3-maps/core'

  import type { MapElementProps } from '../types.js'

  import { resolveInteractionStyle, useInteractionEvents } from '@d3-maps/core'
  import { getContext } from 'svelte'

  import { MAP_ZOOM_CONTEXT } from '../context.js'

  type SVGMouseEvent = MouseEvent & { currentTarget: EventTarget & SVGElement }

  const { tag = 'path', styles, style, children, ...attributes }: MapElementProps = $props()
  let interactionState = $state<InteractionState>('default')
  let controller: InteractionController<MouseEvent> | undefined
  const isZoomed = Boolean(getContext(MAP_ZOOM_CONTEXT))
  const resolvedStyle = $derived([style, resolveInteractionStyle(interactionState, styles)].filter(Boolean).join(';'))
  // Capture on the element before D3 stops propagation at the SVG.
  const zoomEvents = $derived(isZoomed
    ? {
      onmousedown: undefined,
      ondblclick: undefined,
      ontouchstart: undefined,
      ontouchmove: undefined,
      ontouchend: undefined,
      ontouchcancel: undefined,
      ondblclickcapture: composeHandlers(attributes.ondblclickcapture, attributes.ondblclick),
      ontouchstartcapture: composeHandlers(attributes.ontouchstartcapture, attributes.ontouchstart),
      ontouchmovecapture: composeHandlers(attributes.ontouchmovecapture, attributes.ontouchmove),
      ontouchendcapture: composeHandlers(attributes.ontouchendcapture, attributes.ontouchend),
      ontouchcancelcapture: composeHandlers(attributes.ontouchcancelcapture, attributes.ontouchcancel),
    }
    : undefined)

  function composeHandlers<T>(
    capture: ((event: T) => void) | null | undefined,
    handler: ((event: T) => void) | null | undefined,
  ) {
    if (!capture || !handler) return capture ?? handler
    return (event: T) => {
      capture(event)
      handler(event)
    }
  }

  $effect(() => {
    if (!tag) return
    const current = useInteractionEvents((next) => {
      interactionState = next
    }, isZoomed)
    controller = current
    interactionState = 'default'
    return () => {
      current.dispose()
      if (controller === current) controller = undefined
    }
  })
</script>

<svelte:element
  this={tag}
  xmlns='http://www.w3.org/2000/svg'
  {...attributes}
  {...zoomEvents}
  style={resolvedStyle}
  onmouseenter={(event: MouseEvent & { currentTarget: EventTarget & SVGElement }) => {
    controller?.onMouseenter()
    attributes.onmouseenter?.(event)
  }}
  onmouseleave={(event: MouseEvent & { currentTarget: EventTarget & SVGElement }) => {
    controller?.onMouseleave()
    attributes.onmouseleave?.(event)
  }}
  onmousedowncapture={(event: SVGMouseEvent) => {
    controller?.onMousedown(event)
    attributes.onmousedowncapture?.(event)
    if (isZoomed) attributes.onmousedown?.(event)
  }}
  onmouseupcapture={(event: SVGMouseEvent) => {
    controller?.onMouseup()
    attributes.onmouseupcapture?.(event)
  }}
  onfocus={(event: FocusEvent & { currentTarget: EventTarget & SVGElement }) => {
    controller?.onFocus()
    attributes.onfocus?.(event)
  }}
  onblur={(event: FocusEvent & { currentTarget: EventTarget & SVGElement }) => {
    controller?.onBlur()
    attributes.onblur?.(event)
  }}
>
  {@render children?.()}
</svelte:element>
