// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { ZoomBehaviorOptions } from '../src'

import { select } from 'd3-selection'
import { zoom } from 'd3-zoom'

import { createMapZoom, getCurrentZoomTransform, zoomIdentity } from '../src'
import { makeTestMapContext, sampleGeoJson } from './fixtures'

const cleanups: (() => void)[] = []

afterEach(() => {
  for (const cleanup of cleanups.reverse()) cleanup()
  cleanups.length = 0
  vi.useRealTimers()
})

function makeFixture() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('viewBox', '0 0 400 300')
  const group = document.createElementNS(svg.namespaceURI, 'g') as SVGGElement
  svg.append(group)
  return { svg, group }
}

function wheel(svg: SVGSVGElement) {
  svg.dispatchEvent(new WheelEvent('wheel', { deltaY: -500, bubbles: true, cancelable: true }))
}

describe('createMapZoom', () => {
  it('updates limits and callbacks during an active wheel gesture', () => {
    vi.useFakeTimers()
    const { svg, group } = makeFixture()
    const context = makeTestMapContext()
    const start = vi.fn()
    const end = vi.fn()
    const firstZoom = vi.fn()
    const nextZoom = vi.fn()
    let options: ZoomBehaviorOptions = { onZoomStart: start, onZoom: firstZoom, onZoomEnd: end }
    const mapZoom = createMapZoom(() => context, () => options)
    const { behavior } = mapZoom
    mapZoom.update()
    cleanups.push(mapZoom.attach(group))
    const wheelListener = select(svg).on('wheel.zoom')

    wheel(svg)
    expect(getCurrentZoomTransform(svg).k).toBe(2)
    options = { ...options, minZoom: 1.5, maxZoom: 3, onZoom: nextZoom }
    mapZoom.update()
    wheel(svg)
    vi.runOnlyPendingTimers()

    expect(mapZoom.behavior).toBe(behavior)
    expect(select(svg).on('wheel.zoom')).toBe(wheelListener)
    expect(behavior.scaleExtent()).toEqual([1.5, 3])
    expect(group.getAttribute('transform')).toBe(String(getCurrentZoomTransform(svg)))
    expect(getCurrentZoomTransform(svg).k).toBe(3)
    expect(firstZoom).toHaveBeenCalledOnce()
    expect(nextZoom).toHaveBeenCalledOnce()
    expect(start).toHaveBeenCalledOnce()
    expect(end).toHaveBeenCalledOnce()
  })

  it('reapplies config over derived and imperative settings and restores removed defaults', () => {
    const { svg } = makeFixture()
    let context = makeTestMapContext()
    let options: ZoomBehaviorOptions = {
      config: {
        clickDistance: 12,
        extent: [[[1, 2], [30, 40]]],
        scaleExtent: [[2, 5]],
        translateExtent: [[[0, 0], [100, 90]]],
      },
    }
    const { behavior, update } = createMapZoom(() => context, () => options)
    update()
    const filter = vi.fn(() => false)
    behavior.filter(filter).clickDistance(4)

    context = { ...context, width: 800, height: 600 }
    update()
    expect(behavior.clickDistance()).toBe(12)
    expect(behavior.extent().call(svg, undefined)).toEqual([[1, 2], [30, 40]])
    expect(behavior.scaleExtent()).toEqual([2, 5])
    expect(behavior.translateExtent()).toEqual([[0, 0], [100, 90]])

    options = {}
    svg.setAttribute('viewBox', '0 0 800 600')
    update()
    expect(behavior.filter()).toBe(filter)
    expect(behavior.clickDistance()).toBe(zoom().clickDistance())
    expect(behavior.extent()).toBe(zoom().extent())
    expect(behavior.extent().call(svg, undefined)).toEqual([[0, 0], [800, 600]])
    expect(behavior.scaleExtent()).toEqual([1, 8])
    expect(behavior.translateExtent()).toEqual([[0, 0], [800, 600]])
  })

  it('dispatches to configured, imperative and component listeners independently', () => {
    const { group } = makeFixture()
    const configured = vi.fn()
    const imperative = vi.fn()
    const onZoom = vi.fn()
    let options: ZoomBehaviorOptions = { config: { on: ['zoom end.analytics', configured] }, onZoom }
    const { behavior, commands, update, attach } = createMapZoom(makeTestMapContext, () => options)
    update()
    cleanups.push(attach(group))
    behavior.on('zoom', imperative)
    const replacement = vi.fn()
    behavior.on('end.analytics', replacement)
    update()
    commands.scaleTo(2, false)

    expect(group.getAttribute('transform')).toContain('scale(2)')
    expect(configured).toHaveBeenCalledTimes(2)
    expect(imperative).toHaveBeenCalledOnce()
    expect(onZoom).toHaveBeenCalledOnce()

    behavior.on('end.analytics', replacement)
    options = { onZoom }
    update()
    commands.reset(false)
    expect(configured).toHaveBeenCalledTimes(2)
    expect(imperative).toHaveBeenCalledTimes(2)
    expect(onZoom).toHaveBeenCalledTimes(2)
    expect(replacement).toHaveBeenCalledOnce()
  })

  it('interrupts a running transition, removes zoom listeners and preserves the last transform', async () => {
    const { svg, group } = makeFixture()
    const { behavior, commands, update, attach } = createMapZoom(makeTestMapContext, () => ({
      config: { touchable: true },
    }))
    update()
    const detach = attach(group)
    cleanups.push(detach)
    const selection = select(svg)
    const click = vi.fn()
    const interrupt = vi.fn()
    selection.on('click.app', click)
    expect(selection.on('touchstart.zoom')).toBeTypeOf('function')
    commands.scaleTo(3, false)
    await new Promise<void>((resolve) => {
      commands.scaleTo(5, { duration: 5000, on: ['start', () => resolve()] })
    })
    behavior.on('end.test', interrupt)
    const transform = getCurrentZoomTransform(svg)
    detach()

    expect(interrupt).toHaveBeenCalledOnce()
    for (const type of ['wheel', 'mousedown', 'dblclick', 'touchstart', 'touchmove', 'touchend', 'touchcancel']) {
      expect(selection.on(`${type}.zoom`)).toBeUndefined()
    }
    svg.dispatchEvent(new MouseEvent('click'))
    expect(click).toHaveBeenCalledOnce()
    commands.reset(false)
    expect(commands.zoomToFeature(sampleGeoJson.features[0])).toBe(false)
    expect(getCurrentZoomTransform(svg)).toBe(transform)
  })

  it.each([true, false])('resumes the SVG zoom when the first instance detaches before replacement %s', (detachFirst) => {
    vi.useFakeTimers()
    const { svg, group } = makeFixture()
    const first = createMapZoom(makeTestMapContext, () => ({ config: { touchable: true } }))
    first.update()
    const detachFirstZoom = first.attach(group)
    cleanups.push(detachFirstZoom)
    first.commands.scaleTo(3, false)
    const stored = getCurrentZoomTransform(svg)

    const replacement = createMapZoom(makeTestMapContext, () => ({ config: { touchable: false } }))
    replacement.update()
    const nextGroup = group.cloneNode() as SVGGElement
    nextGroup.removeAttribute('transform')
    group.replaceWith(nextGroup)
    if (detachFirst) detachFirstZoom()
    cleanups.push(replacement.attach(nextGroup))
    if (!detachFirst) detachFirstZoom()

    first.commands.reset(false)
    expect(getCurrentZoomTransform(svg).k).toBe(3)
    expect(nextGroup.getAttribute('transform')).toBe(String(stored))
    expect(select(svg).on('touchstart.zoom')).toBeUndefined()

    wheel(svg)
    vi.runOnlyPendingTimers()
    expect(getCurrentZoomTransform(svg).k).toBe(6)
    expect(nextGroup.getAttribute('transform')).toContain('scale(6)')
    replacement.commands.reset(false)
    expect(getCurrentZoomTransform(svg)).toBe(zoomIdentity)
  })
})
