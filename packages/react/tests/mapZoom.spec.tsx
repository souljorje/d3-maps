import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'

import type {
  MapContext,
  ZoomCommands,
  ZoomModifiers,
  ZoomObject,
} from '@d3-maps/core'
import type {
  ComponentProps,
  MouseEvent,
  RefObject,
} from 'react'

import type { MapZoomRef } from '../src/hooks/useMapZoom'

import {
  getFeatureZoomTransform,
  zoomIdentity,
} from '@d3-maps/core'
import {
  fireEvent,
  render,
  screen,
} from '@testing-library/react'
import {
  createRef,
  StrictMode,
  use,
  useRef,
} from 'react'
import { renderToString } from 'react-dom/server'

import { MapBase } from '../src/components/MapBase'
import { MapFeature } from '../src/components/MapFeature'
import { MapZoom } from '../src/components/MapZoom'
import { useCreateMapZoom } from '../src/hooks/useCreateMapZoom'
import { MapZoomContextValue, useMapZoom } from '../src/hooks/useMapZoom'
import { sampleGeoJson } from './fixtures'

const useInteractionSpy = vi.hoisted(() => vi.fn())

vi.mock('../src/hooks/useInteraction', async () => {
  const actual = await vi.importActual<typeof import('../src/hooks/useInteraction')>('../src/hooks/useInteraction')

  return {
    ...actual,
    useInteraction: (...args: Parameters<typeof actual.useInteraction>) => {
      useInteractionSpy(...args)
      return actual.useInteraction(...args)
    },
  }
})

const emptyFeature: ZoomObject = {
  type: 'Feature',
  properties: {},
  geometry: {
    type: 'Polygon',
    coordinates: [
      [
        [0, 0],
        [0, 0],
        [0, 0],
        [0, 0],
      ],
    ],
  },
} as const

describe('mapZoom', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('does not provide zoom context outside MapZoom', () => {
    let captured: unknown

    function Probe() {
      captured = use(MapZoomContextValue)
      return null
    }

    render(
      <MapBase fit={sampleGeoJson}>
        <Probe />
      </MapBase>,
    )

    expect(captured).toBe(false)
  })

  it('provides map zoom context for descendants', () => {
    let captured: unknown

    function Probe() {
      captured = use(MapZoomContextValue)
      return null
    }

    render(
      <MapBase fit={sampleGeoJson}>
        <MapZoom>
          <Probe />
        </MapZoom>
      </MapBase>,
    )

    expect(captured).toBe(true)
  })

  it('wires zoom behavior and forwards native D3 zoom events', () => {
    const onZoomStart = vi.fn()
    const onZoom = vi.fn()
    const onZoomEnd = vi.fn()
    const {
      zoomRef,
      zoomGroup,
    } = renderZoom({
      minZoom: 1,
      maxZoom: 6,
      config: { scaleExtent: [[1, 6]] },
      onZoomStart,
      onZoom,
      onZoomEnd,
    })

    expect(zoomRef.current?.zoomBehavior.scaleExtent()).toEqual([1, 6])

    const transform = zoomIdentity.scale(2)
    zoomRef.current?.transform(transform, false)

    expect(onZoomStart).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ type: 'start' }))
    expect(onZoom).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ type: 'zoom', transform }))
    expect(onZoomEnd).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ type: 'end', transform }))
    expect(zoomGroup.getAttribute('transform')).toBe(transform.toString())
  })

  it('creates the behavior during render without attaching to the DOM', () => {
    function Probe() {
      const group = useRef<SVGGElement | null>(null)
      const { zoomBehavior, commands } = useCreateMapZoom(group, { minZoom: 1, maxZoom: 8 }, {})
      expect(zoomBehavior).toBeTypeOf('function')
      expect(commands.zoomToFeature(sampleGeoJson.features[0])).toBe(false)
      return <g ref={group} />
    }

    expect(renderToString(<MapBase><Probe /></MapBase>)).toContain('<g></g>')
  })

  it('uses one behavior through StrictMode and prop updates and detaches on unmount', () => {
    const ref = createRef<MapZoomRef>()
    const tree = (width: number, maxZoom: number, config: ZoomModifiers) => (
      <StrictMode>
        <MapBase width={width} height={300}>
          <MapZoom ref={ref} maxZoom={maxZoom} config={config} />
        </MapBase>
      </StrictMode>
    )
    const config = { duration: 100 }
    const { rerender, unmount, container } = render(tree(400, 8, config))
    const zoom = ref.current!
    const { zoomBehavior: behavior, container: group } = zoom
    const svg = container.querySelector('svg')!
    zoom.scaleTo(3, false)
    expectScale(group!, 3)

    behavior.duration(20)
    rerender(tree(800, 4, config))
    expect(ref.current?.zoomBehavior).toBe(behavior)
    expect(behavior.scaleExtent()).toEqual([1, 4])
    expect(behavior.translateExtent()).toEqual([[0, 0], [800, 300]])
    expect(behavior.duration()).toBe(20)
    expectScale(group!, 3)

    rerender(tree(800, 4, { ...config }))
    expect(ref.current?.zoomBehavior).toBe(behavior)
    expect(behavior.duration()).toBe(100)

    unmount()
    expect(zoom.zoomBehavior).toBe(behavior)
    zoom.reset(false)
    expectScale(group!, 3)
    expect(fireEvent.wheel(svg, { deltaY: -500 })).toBe(true)
  })

  it('resumes the current zoom when a new MapZoom mounts in the same SVG', () => {
    const ref = createRef<MapZoomRef>()
    const tree = (key: string) => <MapBase><MapZoom key={key} ref={ref} /></MapBase>
    const { rerender } = render(tree('first'))
    const first = ref.current!
    first.scaleTo(3, false)

    rerender(tree('second'))
    expect(ref.current?.container).not.toBe(first.container)
    expectScale(ref.current!.container!, 3)
  })

  it('delivers feature mouse events once and clears the active style after a pan', () => {
    const ref = createRef<MapZoomRef>()
    const featureRef = createRef<SVGPathElement>()
    const down = vi.fn((event: MouseEvent<SVGPathElement>) => event.currentTarget)
    const downCapture = vi.fn()
    const doubleClick = vi.fn()
    const doubleClickCapture = vi.fn()
    const up = vi.fn()
    const zoomStart = vi.fn()
    render(
      <MapBase>
        <MapZoom ref={ref} config={{ duration: 0 }} onZoomStart={zoomStart}>
          <MapFeature
            ref={featureRef}
            d="M0,0L10,0"
            styles={{ default: { opacity: 0.9 }, active: { opacity: 0.7 } }}
            onMouseDown={down}
            onMouseDownCapture={downCapture}
            onDoubleClick={doubleClick}
            onDoubleClickCapture={doubleClickCapture}
            onMouseUp={up}
          />
        </MapZoom>
      </MapBase>,
    )
    const path = featureRef.current!
    ref.current?.scaleTo(3, false)
    const group = ref.current!.container!
    const initialTransform = group.getAttribute('transform')
    zoomStart.mockClear()
    dispatchMouse(path, 'mousedown', 30)
    expect(down).toHaveBeenCalledOnce()
    expect(down).toHaveReturnedWith(path)
    expect(downCapture).toHaveBeenCalledOnce()
    expect(downCapture).toHaveBeenCalledBefore(down)
    expect(down).toHaveBeenCalledBefore(zoomStart)
    expect(path.style.opacity).toBe('0.7')
    dispatchMouse(window, 'mousemove', 60)
    expect(group.getAttribute('transform')).not.toBe(initialTransform)
    dispatchMouse(path, 'mouseup', 60)
    expect(up).not.toHaveBeenCalled()
    expect(path.style.opacity).toBe('0.9')

    dispatchMouse(path, 'dblclick', 60)
    expect(doubleClick).toHaveBeenCalledOnce()
    expect(doubleClickCapture).toHaveBeenCalledOnce()
    expect(doubleClickCapture).toHaveBeenCalledBefore(doubleClick)
  })

  it('delivers feature touch handlers through an active D3 gesture', () => {
    const ref = createRef<SVGPathElement>()
    const start = vi.fn()
    const move = vi.fn()
    const end = vi.fn()
    const cancel = vi.fn()
    const zoomStart = vi.fn()
    render(
      <MapBase>
        <MapZoom config={{ touchable: true }} onZoomStart={zoomStart}>
          <MapFeature
            ref={ref}
            d="M0,0L10,0"
            onTouchStart={start}
            onTouchMove={move}
            onTouchEnd={end}
            onTouchCancel={cancel}
          />
        </MapZoom>
      </MapBase>,
    )
    const path = ref.current!
    const touch = { identifier: 1, clientX: 20, clientY: 20, target: path }
    const touches = [touch]
    fireEvent.touchStart(path, { touches, changedTouches: touches })
    fireEvent.touchMove(path, { touches, changedTouches: touches })
    fireEvent.touchEnd(path, { touches: [], changedTouches: touches })
    fireEvent.touchCancel(path, { touches: [], changedTouches: touches })
    expect(start).toHaveBeenCalledOnce()
    expect(move).toHaveBeenCalledOnce()
    expect(end).toHaveBeenCalledOnce()
    expect(cancel).toHaveBeenCalledOnce()
    expect(zoomStart).toHaveBeenCalledOnce()
  })

  it('exposes transform and applies a native D3 zoom transform', () => {
    const {
      zoomRef,
      zoomGroup,
    } = renderZoom()
    const transform = zoomIdentity.translate(10, 20).scale(3)

    zoomRef.current?.transform(transform, false)

    expect(zoomGroup.getAttribute('transform')).toBe(transform.toString())
  })

  it('exposes scaleWith and scaleTo through D3 scale helpers', () => {
    const {
      zoomRef,
      zoomGroup,
    } = renderZoom()

    zoomRef.current?.scaleWith(0.5, false)
    expectScale(zoomGroup, 1.5)

    zoomRef.current?.scaleTo(3, false)
    expectScale(zoomGroup, 3)
  })

  it('proxies zoom commands through useMapZoom', () => {
    let zoom: ZoomCommands | undefined

    function Probe() {
      const zoomRef = useRef<MapZoomRef | null>(null)
      zoom = useMapZoom(zoomRef)

      return (
        <MapZoom
          ref={zoomRef}
          data-testid="map-zoom-group"
        />
      )
    }

    render(
      <MapBase fit={sampleGeoJson}>
        <Probe />
      </MapBase>,
    )

    const transform = zoomIdentity.scale(2.5)
    zoom?.transform(transform, false)

    expect(screen.getByTestId('map-zoom-group').getAttribute('transform')).toBe(transform.toString())
  })

  it('exposes zoomToFeature and resolves the feature transform through core', () => {
    const {
      context,
      zoomRef,
      zoomGroup,
    } = renderZoom()
    const feature = sampleGeoJson.features[0]
    const expectedTransform = getFeatureZoomTransform(context, feature, {
      minZoom: 1,
      maxZoom: 8,
      padding: 12,
    })

    expect(expectedTransform).toBeDefined()
    expect(zoomRef.current?.zoomToFeature(feature, 12, false)).toBe(true)
    expect(zoomGroup.getAttribute('transform')).toBe(expectedTransform?.toString())
  })

  it('returns false when zoomToFeature cannot resolve a transform', () => {
    const {
      zoomRef,
      zoomGroup,
    } = renderZoom()

    expect(zoomRef.current?.zoomToFeature(emptyFeature)).toBe(false)
    expect(zoomGroup.getAttribute('transform')).toBeNull()
  })

  it('exposes reset and applies the identity transform', () => {
    const {
      zoomRef,
      zoomGroup,
    } = renderZoom()

    zoomRef.current?.transform(zoomIdentity.translate(10, 20).scale(3), false)
    zoomRef.current?.reset(false)

    expect(zoomGroup.getAttribute('transform')).toBe(zoomIdentity.toString())
  })

  it('changing zoom props does not rerender stable feature children that only need zoom presence', () => {
    const { rerender } = render(
      <MapBase fit={sampleGeoJson}>
        <MapZoom minZoom={1}>
          <MapFeature d="M0,0L10,0" />
        </MapZoom>
      </MapBase>,
    )

    expect(useInteractionSpy).toHaveBeenCalledTimes(1)

    rerender(
      <MapBase fit={sampleGeoJson}>
        <MapZoom minZoom={2}>
          <MapFeature d="M0,0L10,0" />
        </MapZoom>
      </MapBase>,
    )

    expect(useInteractionSpy).toHaveBeenCalledTimes(1)
  })
})

function renderZoom(
  props: Partial<ComponentProps<typeof MapZoom>> = {},
): {
  context: MapContext
  zoomRef: RefObject<MapZoomRef | null>
  zoomGroup: SVGElement
} {
  let context: MapContext | undefined
  let zoomRef: RefObject<MapZoomRef | null> | undefined

  function Probe() {
    zoomRef = useRef<MapZoomRef | null>(null)

    return (
      <MapZoom
        ref={zoomRef}
        data-testid="map-zoom-group"
        {...props}
      />
    )
  }

  render(
    <MapBase fit={sampleGeoJson}>
      {(mapContext) => {
        context = mapContext
        return <Probe />
      }}
    </MapBase>,
  )

  return {
    context: context as MapContext,
    zoomRef: zoomRef as RefObject<MapZoomRef | null>,
    zoomGroup: getZoomGroup(),
  }
}

function expectScale(element: Element, scale: number): void {
  const match = element.getAttribute('transform')?.match(/scale\(([^)]+)\)/)
  expect(Number(match?.[1])).toBeCloseTo(scale)
}

function dispatchMouse(target: Element | Window, type: string, coordinate: number): void {
  const event = new window.MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: coordinate,
    clientY: coordinate,
  })
  Object.defineProperty(event, 'view', { value: document.defaultView })
  fireEvent(target, event)
}

function getZoomGroup(): SVGElement {
  const element = screen.getByTestId('map-zoom-group')
  if (!(element instanceof SVGElement)) {
    throw new TypeError('Expected map zoom group to be an SVG element')
  }

  return element
}
