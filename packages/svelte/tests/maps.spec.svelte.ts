import { afterEach, describe, expect, it, vi } from 'vitest'

import type { MapZoomHandle, ZoomModifiers } from '../src'

import { flushSync, mount, unmount } from 'svelte'

import { sampleGeoJsonTwoFeatures, sampleTopology } from '../../../tests/fixtures/mapData'
import { makeMapContext, MapElement, MapSphere, MapZoom, useMapZoom, zoomIdentity } from '../src'
import { MAP_CONTEXT } from '../src/context'
import CustomFeatures from './CustomFeatures.svelte'
import Harness from './Harness.svelte'

const cleanup: (() => Promise<void>)[] = []

afterEach(async () => {
  for (const dispose of cleanup.splice(0)) await dispose()
  document.body.replaceChildren()
})

function target(): HTMLDivElement {
  const element = document.createElement('div')
  document.body.append(element)
  return element
}

describe('svelte map components', () => {
  it('renders all layers and reacts to dimensions and provided context', () => {
    const props = $state({ width: 600, context: undefined as ReturnType<typeof makeMapContext> | undefined })
    const container = target()
    const component = mount(Harness, { target: container, props })
    cleanup.push(() => unmount(component))
    flushSync()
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
    props.width = 800
    flushSync()
    expect(svg.getAttribute('viewBox')).toBe('0 0 800 400')
    expect(feature.getAttribute('d')).not.toBe(oldPath)
    props.context = makeMapContext({ width: 320, height: 240 })
    flushSync()
    expect(svg.getAttribute('viewBox')).toBe('0 0 320 240')
  })

  it('preserves keyed feature elements and supports topology data', () => {
    const props = $state({ data: sampleGeoJsonTwoFeatures as typeof sampleGeoJsonTwoFeatures | typeof sampleTopology })
    const container = target()
    const component = mount(Harness, { target: container, props })
    cleanup.push(() => unmount(component))
    flushSync()
    const paths = [...container.querySelectorAll('[data-d3m="feature"]')]
    props.data = { ...sampleGeoJsonTwoFeatures, features: [...sampleGeoJsonTwoFeatures.features].reverse() }
    flushSync()
    expect([...container.querySelectorAll('[data-d3m="feature"]')]).toEqual(paths.reverse())
    props.data = sampleTopology
    flushSync()
    expect(container.querySelectorAll('[data-d3m="feature"]')).toHaveLength(1)
  })

  it('supports generic transformers and custom feature snippets', () => {
    const container = target()
    const component = mount(CustomFeatures, { target: container })
    cleanup.push(() => unmount(component))
    flushSync()
    expect(container.querySelectorAll('[data-score="42"]')).toHaveLength(2)
  })

  it('merges native styles, forwards events, and recovers after a global mouseup', () => {
    const onmouseenter = vi.fn()
    const container = target()
    const component = mount(Harness, { target: container, props: { onmouseenter } })
    cleanup.push(() => unmount(component))
    flushSync()
    const path = container.querySelector<SVGElement>('[data-testid="interactive"]')!
    expect(path.style.fill).toBe('orange')
    expect(path.style.opacity).toBe('0.9')
    path.dispatchEvent(new MouseEvent('mouseenter'))
    flushSync()
    expect(onmouseenter).toHaveBeenCalledOnce()
    expect(path.style.opacity).toBe('0.8')
    path.dispatchEvent(new FocusEvent('focus'))
    path.dispatchEvent(new MouseEvent('mousedown'))
    flushSync()
    expect(path.style.opacity).toBe('0.7')
    window.dispatchEvent(new MouseEvent('mouseup'))
    flushSync()
    expect(path.style.opacity).toBe('0.6')
    path.dispatchEvent(new FocusEvent('blur'))
    flushSync()
    expect(path.style.opacity).toBe('0.9')
  })

  it('calls native capture and bubble mouse callbacks once outside MapZoom', () => {
    const onmousedown = vi.fn()
    const onmouseup = vi.fn()
    const onmousedowncapture = vi.fn()
    const onmouseupcapture = vi.fn()
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    document.body.append(svg)
    const component = mount(MapElement, {
      target: svg,
      props: { onmousedown, onmouseup, onmousedowncapture, onmouseupcapture },
    })
    cleanup.push(() => unmount(component))
    flushSync()

    const path = svg.querySelector('path')!
    path.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    path.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }))

    expect(onmousedown).toHaveBeenCalledOnce()
    expect(onmouseup).toHaveBeenCalledOnce()
    expect(onmousedowncapture).toHaveBeenCalledOnce()
    expect(onmouseupcapture).toHaveBeenCalledOnce()
  })

  it('composes mousedown captures and clears the pressed style after a pan', () => {
    const onmousedown = vi.fn((event: MouseEvent) => event.currentTarget)
    const onmousedowncapture = vi.fn()
    const onmouseup = vi.fn()
    const onRootMousedown = vi.fn()
    const container = target()
    const component = mount(Harness, { target: container, props: { onmousedown, elementEvents: { onmousedowncapture, onmouseup } } })
    cleanup.push(() => unmount(component))
    flushSync()
    container.addEventListener('mousedown', onRootMousedown)

    const path = container.querySelector<SVGElement>('[data-testid="interactive"]')!
    const view = document.defaultView!
    const mousedown = new MouseEvent('mousedown', { bubbles: true })
    const mouseup = new MouseEvent('mouseup', { bubbles: true, cancelable: true })
    // jsdom rejects Vitest's window proxy in the constructor's view option.
    Object.defineProperty(mousedown, 'view', { value: view })
    Object.defineProperty(mouseup, 'view', { value: view })
    path.dispatchEvent(new FocusEvent('focus'))
    path.dispatchEvent(mousedown)
    flushSync()
    expect(path.style.opacity).toBe('0.7')
    path.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: 20 }))
    path.dispatchEvent(mouseup)
    flushSync()

    expect(onmousedowncapture).toHaveBeenCalledOnce()
    expect(onmousedown).toHaveBeenCalledOnce()
    expect(onmousedown).toHaveReturnedWith(path)
    expect(onmouseup).not.toHaveBeenCalled()
    expect(mouseup.defaultPrevented).toBe(true)
    expect(onRootMousedown).not.toHaveBeenCalled()
    expect(path.style.opacity).toBe('0.6')
  })

  it.each(['touchend', 'touchcancel'] as const)('calls double-click and touch callbacks before D3 stops %s', async (release) => {
    const eventTypes = ['dblclick', 'touchstart', 'touchmove', release] as const
    const elementEvents = {
      ondblclick: vi.fn(),
      ondblclickcapture: vi.fn(),
      ontouchstart: vi.fn(),
      ontouchmove: vi.fn(),
      ontouchend: vi.fn(),
      ontouchcancel: vi.fn(),
    }
    const container = target()
    const component = mount(Harness, {
      target: container,
      props: { elementEvents, zoomConfig: { duration: 0, touchable: true } },
    })
    cleanup.push(() => unmount(component))
    flushSync()
    // Svelte defers installing native touch listeners until the node is inserted.
    await Promise.resolve()

    const onRootEvent = vi.fn()
    for (const type of eventTypes) container.addEventListener(type, onRootEvent)
    const path = container.querySelector('[data-testid="interactive"]')!
    const touch = { identifier: 1, clientX: 10, clientY: 10 } as Touch
    const options = { bubbles: true, cancelable: true, changedTouches: [touch] }
    const events = [
      new MouseEvent('dblclick', options),
      new TouchEvent('touchstart', { ...options, touches: [touch] }),
      new TouchEvent('touchmove', { ...options, touches: [touch] }),
      new TouchEvent(release, options),
    ]

    for (const event of events) path.dispatchEvent(event)

    for (const [index, type] of eventTypes.entries()) {
      expect(elementEvents[`on${type}`]).toHaveBeenCalledExactlyOnceWith(events[index])
    }
    expect(elementEvents.ondblclickcapture).toHaveBeenCalledExactlyOnceWith(events[0])
    expect(onRootEvent).not.toHaveBeenCalled()
  })

  it('exposes commands, updates zoom configuration, and disposes on unmount', async () => {
    let zoom: MapZoomHandle | undefined
    const onReady = (value: MapZoomHandle): void => {
      zoom = value
    }
    const props = $state({ width: 600, maxZoom: 8, onReady })
    const container = target()
    const component = mount(Harness, { target: container, props })
    flushSync()
    const group = container.querySelector('[data-d3m="zoom"]')!
    const commands = useMapZoom(() => zoom)
    commands.transform(zoomIdentity.scale(2), false)
    expect(group.getAttribute('transform')).toContain('scale(2)')
    props.width = 800
    props.maxZoom = 4
    flushSync()
    expect(zoom?.getZoomBehavior().scaleExtent()).toEqual([1, 4])
    expect(zoom?.getZoomBehavior().translateExtent()).toEqual([[0, 0], [800, 400]])
    expect(group.getAttribute('transform')).toContain('scale(2)')
    commands.scaleWith(20, false)
    expect(group.getAttribute('transform')).toContain('scale(4)')
    commands.reset(false)
    expect(group.getAttribute('transform')).toContain('scale(1)')
    const behavior = zoom?.getZoomBehavior()
    await unmount(component)
    expect(behavior).toBeDefined()
    expect(zoom?.getZoomBehavior()).toBe(behavior)
    expect(commands.zoomToFeature({ type: 'Sphere' })).toBe(false)
  })

  it('reapplies in-place zoom config changes and preserves imperative filters on resize', () => {
    const zoomConfig = $state<ZoomModifiers>({ scaleExtent: [[1, 6]] })
    const onReady = vi.fn<(handle: MapZoomHandle) => void>()
    const props = $state({ width: 600, zoomConfig, onReady })
    const component = mount(Harness, { target: target(), props })
    cleanup.push(() => unmount(component))
    flushSync()

    const [[handle]] = onReady.mock.calls
    const behavior = handle.getZoomBehavior()
    const defaultFilter = behavior.filter()
    expect(behavior.scaleExtent()).toEqual([1, 6])

    const configFilter = (): boolean => true
    zoomConfig.filter = [configFilter]
    flushSync()
    expect(behavior.filter()).toBe(configFilter)

    zoomConfig.scaleExtent![0][1] = 4
    flushSync()
    expect(behavior.scaleExtent()).toEqual([1, 4])

    const imperativeFilter = (): boolean => false
    behavior.filter(imperativeFilter)
    props.width = 800
    flushSync()
    expect(behavior.translateExtent()).toEqual([[0, 0], [800, 400]])
    expect(behavior.filter()).toBe(imperativeFilter)

    delete zoomConfig.filter
    delete zoomConfig.scaleExtent
    flushSync()
    expect(behavior.filter()).toBe(defaultFilter)
    expect(behavior.scaleExtent()).toEqual([1, 8])
  })

  it('exposes the same behavior before attachment and after detachment', async () => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('viewBox', '0 0 600 300')
    document.body.append(svg)
    const onReady = vi.fn<(handle: MapZoomHandle) => void>()
    const component = mount(MapZoom, {
      target: svg,
      context: new Map([[MAP_CONTEXT, makeMapContext]]),
      props: { onReady },
    })
    const behavior = component.getZoomBehavior()
    expect(behavior).toBeTypeOf('function')
    expect(onReady).not.toHaveBeenCalled()
    flushSync()
    const [[handle]] = onReady.mock.calls
    expect(handle.getZoomBehavior()).toBe(behavior)
    await unmount(component)
    expect(handle.getZoomBehavior()).toBe(behavior)
  })

  it('resumes zoom when MapZoom remounts in the same SVG', () => {
    let zoom: MapZoomHandle | undefined
    const props = $state({
      hasZoom: true,
      onReady: (value: MapZoomHandle) => {
        zoom = value
      },
    })
    const container = target()
    const component = mount(Harness, { target: container, props })
    cleanup.push(() => unmount(component))
    flushSync()

    const svg = container.querySelector('svg')
    const transform = zoomIdentity.scale(3)
    zoom?.transform(transform, false)
    expect(container.querySelector('[data-d3m="zoom"]')?.getAttribute('transform')).toBe(String(transform))
    props.hasZoom = false
    flushSync()
    expect(container.querySelector('[data-d3m="zoom"]')).toBeNull()
    props.hasZoom = true
    flushSync()
    const group = container.querySelector('[data-d3m="zoom"]')
    expect(container.querySelector('svg')).toBe(svg)
    expect(group?.getAttribute('transform')).toBe(String(transform))
    zoom?.scaleWith(1, false)
    expect(group?.getAttribute('transform')).toContain('scale(4)')
  })

  it('uses unique sphere clips and can disable clipping reactively', () => {
    const props = $state({ noClip: false })
    const container = target()
    const component = mount(Harness, { target: container, props })
    cleanup.push(() => unmount(component))
    flushSync()
    const clip = container.querySelector('clipPath')!
    const content = container.querySelector('[data-d3m="sphere-content"]')!
    expect(content.getAttribute('clip-path')).toBe(`url(#${clip.id})`)
    props.noClip = true
    flushSync()
    expect(container.querySelector('clipPath')).toBeNull()
    expect(content.hasAttribute('clip-path')).toBe(false)
  })

  it('reports missing map context', () => {
    expect(() => mount(MapSphere, { target: target() })).toThrow('useMapContext must be used inside MapBase')
  })
})
