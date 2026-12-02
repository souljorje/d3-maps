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

import type { MapZoomRef } from '../src/hooks/useMapZoom'

import {
  createZoomBehavior,
  getFeatureZoomTransform,
  zoomIdentity,
} from '@d3-maps/core'
import { mount } from '@vue/test-utils'
import {
  defineComponent,
  h,
  inject,
  nextTick,
  reactive,
  useTemplateRef,
} from 'vue'

import {
  MapBase,
  MapZoom,
} from '../src'
import { mapZoomKey, useCreateMapZoom } from '../src/hooks/useCreateMapZoom'
import { useMapZoom } from '../src/hooks/useMapZoom'
import { sampleGeoJson } from './fixtures'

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
    let injectedZoom: unknown

    const wrapper = mount(defineComponent({
      setup() {
        injectedZoom = inject(mapZoomKey, undefined)
        return () => h('text', { 'data-testid': 'zoom-value' }, String(injectedZoom))
      },
    }))

    expect(wrapper.get('[data-testid="zoom-value"]').text()).toBe('undefined')
  })

  it('provides map zoom context for descendants', () => {
    let injectedZoom: unknown

    mount(defineComponent({
      setup() {
        return () => h(MapBase, {
          fit: sampleGeoJson,
        }, {
          default: () => h(MapZoom, null, {
            default: () => h(defineComponent({
              setup() {
                injectedZoom = inject(mapZoomKey, undefined)
                return () => null
              },
            })),
          }),
        })
      },
    }))

    expect(injectedZoom).toBe(true)
  })

  it('wires zoom behavior and forwards native D3 zoom events', async () => {
    const onZoomStart = vi.fn()
    const onZoom = vi.fn()
    const onZoomEnd = vi.fn()
    const {
      wrapper,
      zoom,
    } = await mountZoom({
      minZoom: 1,
      maxZoom: 6,
      config: { scaleExtent: [[1, 6]] },
      onZoomStart,
      onZoom,
      onZoomEnd,
    })

    expect(zoom.zoomBehavior.scaleExtent()).toEqual([1, 6])

    const transform = zoomIdentity.scale(2)
    zoom.transform(transform, false)

    expect(onZoomStart).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ type: 'start' }))
    expect(onZoom).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ type: 'zoom', transform }))
    expect(onZoomEnd).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ type: 'end', transform }))
    expect(wrapper.get('[data-testid="map-zoom-group"]').attributes('transform')).toBe(transform.toString())
  })

  it('creates the behavior in setup before the group is mounted', () => {
    const Probe = defineComponent({
      setup() {
        const group = useTemplateRef<SVGGElement>('group')
        const { zoomBehavior, commands } = useCreateMapZoom(group, { minZoom: 2, maxZoom: 6 }, {})
        expect(group.value).toBeNull()
        expect(zoomBehavior.scaleExtent()).toEqual([2, 6])
        expect(commands.zoomToFeature(sampleGeoJson.features[0])).toBe(false)
        return () => h('g', { ref: 'group' })
      },
    })
    const wrapper = mount(MapBase, { slots: { default: () => h(Probe) } })
    wrapper.unmount()
  })

  it('keeps the exposed behavior stable across updates and detaches on unmount', async () => {
    const wrapper = mount(defineComponent({
      props: { width: Number, maxZoom: Number, duration: Number },
      setup(props) {
        return () => h(MapBase, { width: props.width, height: 300 }, {
          default: () => h(MapZoom, {
            ref: 'zoom',
            maxZoom: props.maxZoom,
            config: props.duration === undefined ? undefined : { duration: props.duration },
          }),
        })
      },
    }), { props: { width: 400, maxZoom: 8 } })
    const zoom = getZoomRef(wrapper)
    const { zoomBehavior: behavior, container: group } = zoom
    const svg = wrapper.get('svg').element
    zoom.scaleTo(3, false)
    expectScale(group!, 3)

    await wrapper.setProps({ width: 800, maxZoom: 4 })
    expect(getZoomRef(wrapper).zoomBehavior).toBe(behavior)
    expect(behavior.scaleExtent()).toEqual([1, 4])
    expect(behavior.translateExtent()).toEqual([[0, 0], [800, 300]])
    expectScale(group!, 3)

    await wrapper.setProps({ duration: 0 })
    expect(getZoomRef(wrapper).zoomBehavior).toBe(behavior)
    expect(behavior.duration()).toBe(0)

    wrapper.unmount()
    expect(zoom.zoomBehavior).toBe(behavior)
    zoom.reset(false)
    expectScale(group!, 3)
    expect(svg.dispatchEvent(new WheelEvent('wheel', { deltaY: -500, cancelable: true }))).toBe(true)
  })

  it('exposes transform and applies a native D3 zoom transform', async () => {
    const {
      wrapper,
      zoom,
    } = await mountZoom()
    const transform = zoomIdentity.translate(10, 20).scale(3)

    zoom.transform(transform, false)

    expect(wrapper.get('[data-testid="map-zoom-group"]').attributes('transform')).toBe(transform.toString())
  })

  it('applies in-place changes to reactive config and resets deleted settings', async () => {
    const firstFilter = vi.fn(() => true)
    const nextFilter = vi.fn(() => false)
    const config = reactive<ZoomModifiers>({ filter: firstFilter })
    const wrapper = mount(defineComponent({
      setup() {
        return () => h(MapBase, null, {
          default: () => h(MapZoom, { ref: 'zoom', config }),
        })
      },
    }))
    const { zoomBehavior: behavior } = getZoomRef(wrapper)
    expect(behavior.filter()).toBe(firstFilter)

    config.filter = nextFilter
    await nextTick()
    expect(getZoomRef(wrapper).zoomBehavior).toBe(behavior)
    expect(behavior.filter()).toBe(nextFilter)

    config.scaleExtent = [[1, 4]]
    await nextTick()
    expect(behavior.scaleExtent()).toEqual([1, 4])

    delete config.filter
    delete config.scaleExtent
    await nextTick()
    expect(behavior.filter()).toBe(createZoomBehavior().filter())
    expect(behavior.scaleExtent()).toEqual([1, 8])
    wrapper.unmount()
  })

  it('exposes scaleWith and scaleTo through D3 scale helpers', async () => {
    const {
      wrapper,
      zoom,
    } = await mountZoom()

    zoom.scaleWith(0.5, false)
    expectScale(wrapper.get('[data-testid="map-zoom-group"]').element, 1.5)

    zoom.scaleTo(3, false)
    expectScale(wrapper.get('[data-testid="map-zoom-group"]').element, 3)
  })

  it('proxies zoom commands through useMapZoom', async () => {
    let commands: ZoomCommands | undefined

    const wrapper = mount(defineComponent({
      setup() {
        const zoomRef = useTemplateRef<MapZoomRef>('zoom')
        commands = useMapZoom(zoomRef)

        return () => h(MapBase, {
          fit: sampleGeoJson,
        }, {
          default: () => h(MapZoom, {
            ref: 'zoom',
            'data-testid': 'map-zoom-group',
          }),
        })
      },
    }))
    await nextTick()

    const transform = zoomIdentity.scale(2.5)
    commands?.transform(transform, false)

    expect(wrapper.get('[data-testid="map-zoom-group"]').attributes('transform')).toBe(transform.toString())
  })

  it('creates zoom commands with a string key via useMapZoom', async () => {
    let commands: ZoomCommands | undefined

    const wrapper = mount(defineComponent({
      setup() {
        commands = useMapZoom('zoom')

        return () => h(MapBase, {
          fit: sampleGeoJson,
        }, {
          default: () => h(MapZoom, {
            ref: 'zoom',
            'data-testid': 'map-zoom-group',
          }),
        })
      },
    }))
    await nextTick()

    const transform = zoomIdentity.scale(2.5)
    commands?.transform(transform, false)

    expect(wrapper.get('[data-testid="map-zoom-group"]').attributes('transform')).toBe(transform.toString())
  })

  it('exposes zoomToFeature and resolves the feature transform through core', async () => {
    const {
      context,
      wrapper,
      zoom,
    } = await mountZoom()
    const feature = sampleGeoJson.features[0]
    const expectedTransform = getFeatureZoomTransform(context, feature, {
      minZoom: 1,
      maxZoom: 8,
      padding: 12,
    })

    expect(expectedTransform).toBeDefined()
    expect(zoom.zoomToFeature(feature, 12, false)).toBe(true)
    expect(wrapper.get('[data-testid="map-zoom-group"]').attributes('transform')).toBe(expectedTransform?.toString())
  })

  it('returns false when zoomToFeature cannot resolve a transform', async () => {
    const {
      wrapper,
      zoom,
    } = await mountZoom()

    expect(zoom.zoomToFeature(emptyFeature)).toBe(false)
    expect(wrapper.get('[data-testid="map-zoom-group"]').attributes('transform')).toBeUndefined()
  })

  it('exposes reset and applies the identity transform', async () => {
    const {
      wrapper,
      zoom,
    } = await mountZoom()

    zoom.transform(zoomIdentity.translate(10, 20).scale(3), false)
    zoom.reset(false)

    expect(wrapper.get('[data-testid="map-zoom-group"]').attributes('transform')).toBe(zoomIdentity.toString())
  })
})

async function mountZoom(props: Record<string, unknown> = {}): Promise<{
  context: MapContext
  wrapper: ReturnType<typeof mount>
  zoom: MapZoomRef
}> {
  let context: MapContext | undefined

  const wrapper = mount(defineComponent({
    render() {
      return h(MapBase, {
        fit: sampleGeoJson,
      }, {
        default: (mapContext: MapContext) => {
          context = mapContext
          return h(MapZoom, {
            ref: 'zoom',
            'data-testid': 'map-zoom-group',
            ...props,
          })
        },
      })
    },
  }))

  await nextTick()

  return {
    context: context as MapContext,
    wrapper,
    zoom: getZoomRef(wrapper),
  }
}

function getZoomRef(wrapper: ReturnType<typeof mount>): MapZoomRef {
  return wrapper.vm.$refs.zoom as MapZoomRef
}

function expectScale(element: Element, scale: number): void {
  const match = element.getAttribute('transform')?.match(/scale\(([^)]+)\)/)
  expect(Number(match?.[1])).toBeCloseTo(scale)
}
