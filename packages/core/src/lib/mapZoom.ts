import type { MapContext } from './map'
import type { DefaultZoomBehavior, ZoomBehaviorOptions, ZoomCommands, ZoomModifiers } from './zoom'

import { select } from 'd3-selection'
import { zoom, zoomIdentity, zoomTransform } from 'd3-zoom'

import { applyModifiers, getSvgElement, noop } from './utils'
import { applyZoomEventTransform, createZoomCommands, createZoomCommandsProxy, ZOOM_DEFAULTS } from './zoom'

const defaults = zoom<SVGSVGElement, unknown>()
const settings = [
  'clickDistance', 'constrain', 'duration', 'extent', 'filter',
  'interpolate', 'tapDistance', 'touchable', 'wheelDelta',
] as const

function configTypenames(typenames: string): string {
  // Give bare config listeners their own D3 slots alongside imperative listeners.
  return typenames.replace(/(^|\s)(start|zoom|end)\.?(?=\s|$)/g, '$1$2.d3maps-config')
}

function applyConfig(behavior: DefaultZoomBehavior, previous?: ZoomModifiers, config?: ZoomModifiers): void {
  for (const key of settings) {
    if (previous?.[key] != null && config?.[key] == null) {
      const get = defaults[key] as () => unknown
      const set = behavior[key] as (value: unknown) => void
      set(get())
    }
  }
  const previousOn = previous?.on
  const on = config?.on
  if (typeof previousOn !== 'string' && previousOn?.[1] && previousOn !== on) {
    const [typenames, listener] = previousOn
    for (const name of configTypenames(typenames).trim().split(/\s+/)) {
      if (behavior.on(name) === listener) behavior.on(name, null)
    }
  }
  applyModifiers(behavior, typeof on !== 'string' && on?.length === 2
    ? { ...config, on: [configTypenames(on[0]), on[1]] as ZoomModifiers['on'] }
    : config)
}

/**
 * Creates a stable map zoom behavior and commands. Call update before the first
 * attach to apply the current options. Detaching keeps the SVG's zoom transform.
 */
export function createMapZoom(
  getContext: () => Pick<MapContext, 'width' | 'height' | 'path'>,
  getOptions: () => ZoomBehaviorOptions,
): {
  behavior: DefaultZoomBehavior
  commands: ZoomCommands
  update: () => void
  attach: (group: SVGGElement) => () => void
} {
  let group: SVGGElement | undefined
  let detach: (() => void) | undefined
  let previousConfig: ZoomModifiers | undefined
  const behavior = zoom<SVGSVGElement, unknown>()
    .on('start.d3maps', (event) => group && getOptions().onZoomStart?.(event))
    .on('zoom.d3maps', (event) => {
      if (!group) return
      applyZoomEventTransform(group, event)
      getOptions().onZoom?.(event)
    })
    .on('end.d3maps', (event) => group && getOptions().onZoomEnd?.(event))

  const commands = createZoomCommands({
    element: () => group,
    behavior: () => behavior,
    context: getContext,
    minZoom: () => behavior.scaleExtent()[0],
    maxZoom: () => behavior.scaleExtent()[1],
    transition: () => getOptions().transition,
  })

  function update(): void {
    const { width, height } = getContext()
    const { minZoom = ZOOM_DEFAULTS.minZoom, maxZoom = ZOOM_DEFAULTS.maxZoom, config } = getOptions()
    behavior.scaleExtent([minZoom, maxZoom]).translateExtent([[0, 0], [width, height]])
    applyConfig(behavior, previousConfig, config)
    previousConfig = config
  }

  function attach(element: SVGGElement): () => void {
    const svg = getSvgElement(element)
    if (!svg) return noop
    detach?.()
    group = element
    // D3 binds touch listeners conditionally, so remove any from an earlier attachment.
    const selection = select(svg).on('.zoom', null).call(behavior)
    const owner = selection.on('mousedown.zoom')
    const transform = zoomTransform(svg)
    if (transform !== zoomIdentity) applyZoomEventTransform(group, { transform })

    function cleanup(): void {
      if (detach !== cleanup) return
      detach = undefined
      group = undefined
      if (selection.on('mousedown.zoom') === owner) selection.on('.zoom', null).interrupt()
    }
    detach = cleanup
    return cleanup
  }

  return { behavior, commands: createZoomCommandsProxy(() => group && commands), update, attach }
}
