import type { JSX } from '@solidjs/web'

import type { MapZoomHandle, MapZoomProps } from '../types'

import { createMapZoom } from '@d3-maps/core'
import { createEffect, deep, omit, onSettled, untrack } from 'solid-js'

import { MapZoomContextValue, useMapContext } from '../context'

export function MapZoom(props: MapZoomProps): JSX.Element {
  let container: SVGGElement | undefined
  let attachedContainer: SVGGElement | null = null
  const context = useMapContext()
  const { behavior, commands, update, configure, attach } = createMapZoom(
    () => untrack(context),
    () => untrack(() => ({
      minZoom: props.minZoom,
      maxZoom: props.maxZoom,
      config: props.config,
      transition: props.transition,
      onZoomStart: props.onZoomStart,
      onZoom: props.onZoom,
      onZoomEnd: props.onZoomEnd,
    })),
  )
  const handle: MapZoomHandle = {
    ...commands,
    getContainer: () => attachedContainer,
    getZoomBehavior: () => behavior,
  }
  const attributes = omit(props, 'minZoom', 'maxZoom', 'transition', 'config', 'onZoomStart', 'onZoom', 'onZoomEnd', 'onReady', 'ref', 'class', 'children')

  createEffect(
    () => {
      const config = props.config
      return config && deep(config)
    },
    () => untrack(configure),
  )

  createEffect(
    () => {
      const { width, height } = context()
      return [width, height, props.minZoom, props.maxZoom] as const
    },
    (settings, previous) => {
      if (previous && settings.some((value, index) => !Object.is(value, previous[index]))) untrack(update)
    },
  )

  createEffect(() => undefined, () => {
    const node = container
    if (!node) return
    const detach = attach(node)
    attachedContainer = node

    return () => {
      detach()
      attachedContainer = null
    }
  })

  onSettled(() => {
    props.onReady?.(handle)
  })

  return (
    <MapZoomContextValue value={handle}>
      <g
        data-d3m="zoom"
        {...attributes}
        ref={[(value: SVGGElement) => {
          container = value
        }, props.ref]}
        class={['d3-map-zoom', props.class]}
      >
        {props.children}
      </g>
    </MapZoomContextValue>
  )
}
