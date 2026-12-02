import type {
  DefaultZoomBehavior,
  ZoomCommands,
  ZoomEvent,
  ZoomProps,
} from '@d3-maps/core'
import type { InjectionKey, Ref } from 'vue'

import { createMapZoom } from '@d3-maps/core'
import {
  onMounted,
  onUnmounted,
  provide,
  watch,
} from 'vue'

import { useMapContext } from './useMapContext'

export const mapZoomKey: InjectionKey<boolean> = Symbol('MapZoom')

export interface MapZoomEventCallbacks {
  onZoomStart?: (event: ZoomEvent) => void
  onZoom?: (event: ZoomEvent) => void
  onZoomEnd?: (event: ZoomEvent) => void
}

export interface ResolvedZoomProps extends ZoomProps {
  minZoom: number
  maxZoom: number
}

export interface CreateMapZoomResult {
  commands: ZoomCommands
  zoomBehavior: DefaultZoomBehavior
}

export function useCreateMapZoom(
  container: Ref<SVGGElement | null>,
  props: Readonly<ResolvedZoomProps>,
  eventCallbacks: MapZoomEventCallbacks,
): CreateMapZoomResult {
  const context = useMapContext()

  const { behavior, commands, update, configure, attach } = createMapZoom(
    () => context.value,
    () => ({
      minZoom: props.minZoom,
      maxZoom: props.maxZoom,
      config: props.config,
      transition: props.transition,
      ...eventCallbacks,
    }),
  )

  provide(mapZoomKey, true)

  watch(() => props.config, configure, { deep: true, immediate: true })
  watch([
    () => context.value.width,
    () => context.value.height,
    () => props.minZoom,
    () => props.maxZoom,
  ], update)

  let detach: (() => void) | undefined
  onMounted(() => {
    if (container.value) detach = attach(container.value)
  })
  onUnmounted(() => {
    detach?.()
  })

  return {
    commands,
    zoomBehavior: behavior,
  }
}
