import { afterEach, describe, expect, it, vi } from 'vitest'

import type { JSX } from '@solidjs/web'
import type { Accessor, Setter } from 'solid-js'

import type { MapContext, MapData, MapFeatureRendered, MapZoomHandle } from '../src'

import { render } from '@solidjs/web'
import { createRoot, createSignal, createStore, flush, For, Show, useContext } from 'solid-js'

import { sampleGeoJsonTwoFeatures, sampleTopology } from '../../../tests/fixtures/mapData'
import { makeMapContext, MapBase, MapElement, MapFeature, MapFeatures, MapSphere, MapZoom, useMapContext, useMapZoom, zoomIdentity } from '../src'
import { MapZoomContextValue } from '../src/context'
import { Harness } from './Harness'

const cleanup: (() => void)[] = []

afterEach(() => {
  for (const dispose of cleanup.splice(0)) dispose()
  document.body.replaceChildren()
})

function mount(view: () => JSX.Element) {
  const container = document.createElement('div')
  document.body.append(container)
  const dispose = render(view, container)
  cleanup.push(dispose)
  flush()
  return { container, dispose }
}

describe('solid map components', () => {
  it('renders all layers and tracks viewport and supplied context changes', () => {
    let updateWidth!: Setter<number>
    let updateContext!: Setter<MapContext | undefined>
    const { container } = mount(() => {
      const [width, setWidth] = createSignal(600)
      const [context, setContext] = createSignal<MapContext>()
      updateWidth = setWidth
      updateContext = setContext
      return <Harness width={width()} context={context()} />
    })
    const svg = container.querySelector('svg')!
    const feature = container.querySelector('[data-d3m="feature"]')!
    const oldPath = feature.getAttribute('d')
    expect(svg.getAttribute('viewBox')).toBe('0 0 600 300')
    expect(svg.getAttribute('aria-label')).toBe('Test map')
    expect(svg.classList.contains('custom-map')).toBe(true)
    expect(svg.hasAttribute('padding')).toBe(false)
    for (const layer of ['annotation', 'graticule', 'mesh', 'marker', 'line', 'sphere']) {
      expect(container.querySelector(`[data-d3m="${layer}"]`)).not.toBeNull()
    }
    updateWidth(800)
    flush()
    expect(svg.getAttribute('viewBox')).toBe('0 0 800 400')
    expect(feature.getAttribute('d')).not.toBe(oldPath)
    updateContext(makeMapContext({ width: 320, height: 240 }))
    flush()
    expect(svg.getAttribute('viewBox')).toBe('0 0 320 240')
  })

  it('preserves keyed nodes across reordering and accepts topology data', () => {
    let update!: Setter<MapData>
    const { container } = mount(() => {
      const [data, setData] = createSignal<MapData>(sampleGeoJsonTwoFeatures)
      update = setData
      return <Harness data={data()} />
    })
    const paths = [...container.querySelectorAll('[data-d3m="feature"]')]
    update({ ...sampleGeoJsonTwoFeatures, features: [...sampleGeoJsonTwoFeatures.features].reverse() })
    flush()
    expect([...container.querySelectorAll('[data-d3m="feature"]')]).toEqual(paths.reverse())
    update(sampleTopology)
    flush()
    expect(container.querySelectorAll('[data-d3m="feature"]')).toHaveLength(1)
  })

  it('keeps the zoom group and transform when the map width changes', () => {
    const [width, setWidth] = createSignal(600)
    let zoom: MapZoomHandle | undefined
    const { container } = mount(() => (
      <MapBase width={width()}>
        <MapZoom
          onReady={(value) => {
            zoom = value
          }}
        />
      </MapBase>
    ))
    const group = container.querySelector('[data-d3m="zoom"]')!
    const behavior = zoom!.getZoomBehavior()
    zoom!.transform(zoomIdentity.translate(10, 20).scale(2), false)
    const transform = group.getAttribute('transform')
    expect(transform).toBe('translate(10,20) scale(2)')
    setWidth(800)
    flush()
    expect(container.querySelector('svg')?.getAttribute('viewBox')).toBe('0 0 800 400')
    expect(container.querySelector('[data-d3m="zoom"]')).toBe(group)
    expect(group.getAttribute('transform')).toBe(transform)
    expect(zoom!.getZoomBehavior()).toBe(behavior)
  })

  it('passes a reactive context accessor to render props', () => {
    const [width, setWidth] = createSignal(600)
    const renderContent = vi.fn((context: () => MapContext) => (
      <Show when={context().width > 600} fallback={<text>Small map</text>}>
        <text>{context().width}</text>
      </Show>
    ))
    const { container } = mount(() => <MapBase width={width()}>{renderContent}</MapBase>)
    expect(container.textContent).toBe('Small map')
    setWidth(800)
    flush()
    expect(container.textContent).toBe('800')
    expect(renderContent).toHaveBeenCalledOnce()
  })

  it('preserves keyed nodes and transformed features in a render prop', () => {
    const [data, setData] = createSignal(sampleGeoJsonTwoFeatures)
    const renderFeatures = vi.fn(({ features }: { features: Accessor<MapFeatureRendered<{ score: number }>[]> }) => (
      <For each={features()} keyed={(feature) => feature.key}>
        {(feature) => <MapFeature d={feature().d} data-score={feature().score} />}
      </For>
    ))
    const { container } = mount(() => (
      <MapBase fit={sampleGeoJsonTwoFeatures}>
        <MapFeatures data={data()} transformer={(features) => features.map((feature) => ({ ...feature, score: 42 }))} getKey={(feature) => `${feature.score}-${feature.id}`}>
          {renderFeatures}
        </MapFeatures>
      </MapBase>
    ))
    const paths = container.querySelectorAll('[data-d3m="feature"]')
    expect(paths).toHaveLength(2)
    expect(paths[0]?.getAttribute('data-score')).toBe('42')
    const reversed = [...sampleGeoJsonTwoFeatures.features].reverse()
    setData({ ...sampleGeoJsonTwoFeatures, features: reversed })
    flush()
    const reordered = container.querySelectorAll('[data-d3m="feature"]')
    expect(reordered).toHaveLength(2)
    expect(reordered[0]).toBe(paths[1])
    expect(reordered[1]).toBe(paths[0])

    setData({ ...sampleGeoJsonTwoFeatures, features: reversed.slice(0, 1) })
    flush()
    const remaining = container.querySelectorAll('[data-d3m="feature"]')
    expect(remaining).toHaveLength(1)
    expect(remaining[0]).toBe(paths[1])

    setData({ ...sampleGeoJsonTwoFeatures, features: reversed })
    flush()
    const added = container.querySelectorAll('[data-d3m="feature"]')
    expect(added).toHaveLength(2)
    expect(added[0]).toBe(paths[1])
    expect(added[1]?.getAttribute('d')).toBe(paths[0]?.getAttribute('d'))
    expect(renderFeatures).toHaveBeenCalledOnce()
  })

  it('combines styles, forwards events, and recovers after global mouseup', () => {
    const onMouseEnter = vi.fn()
    const { container } = mount(() => <Harness onMouseEnter={onMouseEnter} />)
    const path = container.querySelector<SVGElement>('[data-testid="interactive"]')!
    expect(path.style.fill).toBe('orange')
    expect(path.style.opacity).toBe('0.9')
    path.dispatchEvent(new MouseEvent('mouseenter'))
    flush()
    expect(onMouseEnter).toHaveBeenCalledOnce()
    expect(path.style.opacity).toBe('0.8')
    path.dispatchEvent(new FocusEvent('focus'))
    path.dispatchEvent(new MouseEvent('mousedown'))
    flush()
    expect(path.style.opacity).toBe('0.7')
    window.dispatchEvent(new MouseEvent('mouseup'))
    flush()
    expect(path.style.opacity).toBe('0.6')
    path.dispatchEvent(new FocusEvent('blur'))
    flush()
    expect(path.style.opacity).toBe('0.9')
  })

  it('delivers double clicks inside MapZoom before D3 stops propagation', () => {
    const onDblClick = vi.fn()
    const { container } = mount(() => (
      <MapBase>
        <MapZoom config={{ duration: [0] }}>
          <MapElement onDblClick={onDblClick} />
        </MapZoom>
      </MapBase>
    ))
    const path = container.querySelector('path')!
    const event = new MouseEvent('dblclick', { bubbles: true, cancelable: true })
    path.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
    expect(onDblClick).toHaveBeenCalledExactlyOnceWith(event)
  })

  it.each(['touchend', 'touchcancel'] as const)('delivers touch events inside MapZoom through %s', (releaseType) => {
    const onTouchStart = vi.fn()
    const onTouchMove = vi.fn()
    const onTouchRelease = vi.fn()
    const { container } = mount(() => (
      <MapBase>
        <MapZoom config={{ touchable: [() => true] }}>
          <MapElement onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchRelease} onTouchCancel={onTouchRelease} />
        </MapZoom>
      </MapBase>
    ))
    const path = container.querySelector('path')!
    const bubbled = vi.fn()
    const touch = { identifier: 0, clientX: 10, clientY: 10 }
    for (const [type, handler] of [['touchstart', onTouchStart], ['touchmove', onTouchMove], [releaseType, onTouchRelease]] as const) {
      container.addEventListener(type, bubbled)
      const event = Object.assign(new Event(type, { bubbles: true, cancelable: true }), {
        touches: type === releaseType ? [] : [touch],
        changedTouches: [touch],
      })
      path.dispatchEvent(event)
      expect(handler).toHaveBeenCalledExactlyOnceWith(event)
    }
    expect(bubbled).not.toHaveBeenCalled()
  })

  it.each([true, false])('clears the pressed style when the zoom gesture filter is %s', (isGestureEnabled) => {
    const onMouseDown = vi.fn((event: MouseEvent) => event.currentTarget)
    const onMouseUp = vi.fn((event: MouseEvent) => event.currentTarget)
    let zoom!: MapZoomHandle
    const { container } = mount(() => (
      <MapBase>
        <MapZoom
          config={{ filter: [() => isGestureEnabled] }}
          onReady={(handle) => {
            zoom = handle
          }}
        >
          <MapElement
            styles={{ default: { opacity: 0.9 }, active: { opacity: 0.7 } }}
            onMouseDown={onMouseDown}
            onMouseUp={onMouseUp}
          />
        </MapZoom>
      </MapBase>
    ))
    const path = container.querySelector('path')!
    const mouseEvent = (type: string, clientX: number) => Object.defineProperty(
      new MouseEvent(type, { bubbles: true, cancelable: true, clientX }),
      'view',
      { value: document.defaultView },
    )
    zoom.transform(zoomIdentity.translate(-50, -20).scale(2), false)
    const group = zoom.getContainer()!
    const initialTransform = group.getAttribute('transform')
    path.dispatchEvent(mouseEvent('mousedown', 30))
    flush()
    expect(onMouseDown).toHaveBeenCalledOnce()
    expect(onMouseDown).toHaveReturnedWith(path)
    expect(path.style.opacity).toBe('0.7')

    window.dispatchEvent(mouseEvent('mousemove', 60))
    expect(group.getAttribute('transform') !== initialTransform).toBe(isGestureEnabled)
    const release = mouseEvent('mouseup', 60)
    path.dispatchEvent(release)
    flush()
    expect(release.defaultPrevented).toBe(isGestureEnabled)
    expect(path.style.opacity).toBe('0.9')
    if (isGestureEnabled) {
      expect(onMouseUp).not.toHaveBeenCalled()
    } else {
      expect(onMouseUp).toHaveBeenCalledExactlyOnceWith(release)
      expect(onMouseUp).toHaveReturnedWith(path)
    }
  })

  it('forwards element refs and rebinds behavior when the tag changes', () => {
    let update!: Setter<'path' | 'g'>
    let element: SVGElement | undefined
    const { container } = mount(() => {
      const [tag, setTag] = createSignal<'path' | 'g'>('path')
      update = setTag
      return (
        <svg>
          <MapElement
            tag={tag()}
            ref={(value) => {
              element = value
            }}
            styles={{ hover: { opacity: 0.5 } }}
          />
        </svg>
      )
    })
    expect(element?.tagName).toBe('path')
    update('g')
    flush()
    expect(element?.tagName).toBe('g')
    element?.dispatchEvent(new MouseEvent('mouseenter'))
    flush()
    expect(container.querySelector('g')?.style.opacity).toBe('0.5')
  })

  it('updates zoom configuration, preserves transforms, and disposes commands', () => {
    let zoom: MapZoomHandle | undefined
    let update!: Setter<number>
    const { container, dispose } = mount(() => {
      const [maxZoom, setMaxZoom] = createSignal(8)
      update = setMaxZoom
      return (
        <Harness
          maxZoom={maxZoom()}
          onReady={(value) => {
            zoom = value
          }}
        />
      )
    })
    const commands = useMapZoom(() => zoom)
    const group = container.querySelector('[data-d3m="zoom"]')!
    expect(zoom?.getZoomBehavior().scaleExtent()).toEqual([1, 8])
    commands.transform(zoomIdentity.scale(2), false)
    expect(group.getAttribute('transform')).toContain('scale(2)')
    update(4)
    flush()
    expect(zoom?.getZoomBehavior()?.scaleExtent()).toEqual([1, 4])
    expect(group.getAttribute('transform')).toContain('scale(2)')
    commands.scaleWith(20, false)
    expect(group.getAttribute('transform')).toContain('scale(4)')
    commands.reset(false)
    expect(group.getAttribute('transform')).toContain('scale(1)')
    const behavior = zoom?.getZoomBehavior()
    dispose()
    cleanup.splice(cleanup.indexOf(dispose), 1)
    expect(zoom?.getZoomBehavior()).toBe(behavior)
    expect(zoom?.getContainer()).toBeNull()
    expect(commands.zoomToFeature({ type: 'Sphere' })).toBe(false)
  })

  it('applies in-place zoom config edits and keeps imperative filters on resize', () => {
    const [width, setWidth] = createSignal(600)
    const initialFilter = () => false
    const nextFilter = () => true
    const [config, setConfig] = createStore<{ filter?: () => boolean, scaleExtent?: [[number, number]] }>({
      filter: initialFilter,
      scaleExtent: [[1, 6]],
    })
    let zoom!: MapZoomHandle
    const { container } = mount(() => (
      <MapBase width={width()}>
        <MapZoom
          config={config}
          onReady={(handle) => {
            zoom = handle
          }}
        />
      </MapBase>
    ))
    const behavior = zoom.getZoomBehavior()
    expect(behavior.filter()).toBe(initialFilter)
    expect(behavior.scaleExtent()).toEqual([1, 6])

    setConfig((draft) => {
      draft.filter = nextFilter
    })
    flush()
    expect(behavior.filter()).toBe(nextFilter)

    setConfig((draft) => {
      draft.scaleExtent![0][1] = 4
    })
    flush()
    expect(behavior.scaleExtent()).toEqual([1, 4])

    const imperativeFilter = () => false
    behavior.filter(imperativeFilter)
    setWidth(800)
    flush()
    expect(behavior.translateExtent()).toEqual([[0, 0], [800, 400]])
    expect(behavior.filter()).toBe(imperativeFilter)

    setConfig((draft) => {
      delete draft.filter
      delete draft.scaleExtent
    })
    flush()
    const svg = container.querySelector('svg')!
    const filter = behavior.filter()
    expect(filter.call(svg, new MouseEvent('mousedown'), undefined)).toBe(true)
    expect(filter.call(svg, new MouseEvent('mousedown', { button: 2 }), undefined)).toBe(false)
    expect(behavior.scaleExtent()).toEqual([1, 8])
    expect(zoom.getZoomBehavior()).toBe(behavior)
  })

  it('exposes behavior before attaching and resumes zoom after remounting on the same SVG', () => {
    const [isMounted, setIsMounted] = createSignal(true)
    const mountHandles: MapZoomHandle[] = []
    let zoom!: MapZoomHandle

    function Probe(): null {
      const handle = useContext(MapZoomContextValue)!
      expect(handle.getZoomBehavior()).toBeTypeOf('function')
      expect(handle.getContainer()).toBeNull()
      mountHandles.push(handle)
      return null
    }

    const { container } = mount(() => (
      <MapBase>
        <Show when={isMounted()}>
          <MapZoom
            onReady={(handle) => {
              zoom = handle
            }}
          >
            <Probe />
          </MapZoom>
        </Show>
      </MapBase>
    ))
    const svg = container.querySelector('svg')!
    const first = zoom
    const firstBehavior = first.getZoomBehavior()
    const originalGroup = first.getContainer()!
    const transform = zoomIdentity.translate(-50, -20).scale(2)
    expect(first).toBe(mountHandles[0])
    first.transform(transform, false)
    expect(originalGroup.getAttribute('transform')).toBe(transform.toString())

    setIsMounted(false)
    flush()
    expect(svg.querySelector('g')).toBeNull()
    expect(first.getContainer()).toBeNull()
    expect(first.getZoomBehavior()).toBe(firstBehavior)
    first.reset(false)

    setIsMounted(true)
    flush()
    const nextGroup = zoom.getContainer()!
    expect(container.querySelector('svg')).toBe(svg)
    expect(zoom).toBe(mountHandles[1])
    expect(nextGroup).not.toBe(originalGroup)
    expect(nextGroup.getAttribute('transform')).toBe(transform.toString())
    zoom.reset(false)
    expect(nextGroup.getAttribute('transform')).toBe(zoomIdentity.toString())
  })

  it('uses distinct clip IDs and supports reactive clipping', () => {
    let update!: Setter<boolean>
    const { container } = mount(() => {
      const [noClip, setNoClip] = createSignal(false)
      update = setNoClip
      return (
        <MapBase>
          <MapSphere noClip={noClip()} />
          <MapSphere />
        </MapBase>
      )
    })
    const clips = [...container.querySelectorAll('clipPath')]
    expect(clips).toHaveLength(2)
    expect(clips[0]!.id).not.toBe(clips[1]!.id)
    const content = container.querySelector('[data-d3m="sphere-content"]')!
    expect(content.getAttribute('clip-path')).toBe(`url(#${clips[0]!.id})`)
    update(true)
    flush()
    expect(container.querySelectorAll('clipPath')).toHaveLength(1)
    expect(content.hasAttribute('clip-path')).toBe(false)
  })

  it('reports missing contexts', () => {
    createRoot((dispose) => {
      expect(useMapContext).toThrow('useMapContext must be used inside MapBase')
      expect(() => useMapZoom()).toThrow('useMapZoom must be used inside MapZoom or receive a target getter')
      dispose()
    })
  })
})
