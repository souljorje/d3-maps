// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest'

import { bindZoomStoppedEvents } from '../src'

describe('bindZoomStoppedEvents', () => {
  it('handles only the stopped events below the svg and removes its listeners', () => {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    const handle = vi.fn((event: Event) => event.currentTarget)
    const handlers = {
      mousedown: handle,
      dblclick: handle,
      touchstart: handle,
      touchmove: handle,
      touchend: handle,
      touchcancel: handle,
    }
    const unbind = bindZoomStoppedEvents(path, handlers)
    for (const type of Object.keys(handlers)) {
      const event = new Event(type, { bubbles: true })
      path.dispatchEvent(event)
      expect(handle).toHaveBeenLastCalledWith(event)
      expect(handle).toHaveLastReturnedWith(path)
    }
    path.dispatchEvent(new MouseEvent('mouseup'))
    expect(handle).toHaveBeenCalledTimes(6)

    unbind()
    for (const type of Object.keys(handlers)) path.dispatchEvent(new Event(type))
    expect(handle).toHaveBeenCalledTimes(6)
  })
})
