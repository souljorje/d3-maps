'use client'

import type {
  DefaultZoomBehavior,
  ZoomCommands,
  ZoomEvent,
  ZoomProps,
} from '@d3-maps/core'
import type { RefObject } from 'react'

import { createMapZoom } from '@d3-maps/core'
import { useLayoutEffect, useState } from 'react'

import { useLatest } from './useLatest'
import { useMapContext } from './useMapContext'

export interface MapZoomEventCallbacks {
  onZoomStart?: (event: ZoomEvent) => void
  onZoom?: (event: ZoomEvent) => void
  onZoomEnd?: (event: ZoomEvent) => void
}

export interface ResolvedMapZoomProps extends ZoomProps {
  minZoom: number
  maxZoom: number
}

export interface CreateMapZoomResult {
  commands: ZoomCommands
  zoomBehavior: DefaultZoomBehavior
}

export function useCreateMapZoom(
  containerRef: RefObject<SVGGElement | null>,
  props: ResolvedMapZoomProps,
  eventCallbacks: MapZoomEventCallbacks,
): CreateMapZoomResult {
  const { minZoom, maxZoom, config } = props
  const context = useMapContext()
  const contextRef = useLatest(context)
  const optionsRef = useLatest({ ...props, ...eventCallbacks })
  const [mapZoom] = useState(() => createMapZoom(
    () => contextRef.current,
    () => optionsRef.current,
  ))

  useLayoutEffect(mapZoom.configure, [mapZoom, config])
  useLayoutEffect(mapZoom.update, [mapZoom, context.width, context.height, minZoom, maxZoom])
  useLayoutEffect(() => {
    const group = containerRef.current
    if (group) return mapZoom.attach(group)
  }, [mapZoom, containerRef])

  return {
    commands: mapZoom.commands,
    zoomBehavior: mapZoom.behavior,
  }
}
