// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { clearWebappSession, seedWebappSession } from '@/test/webapp-session'

import { installBrowserDesktopBridge } from './browser-desktop-bridge'

const bootstrap = window as Window & {
  __HERMES_AUTH_REQUIRED__?: boolean
  __HERMES_BASE_PATH__?: string
}

afterEach(() => {
  Reflect.deleteProperty(window, 'hermesDesktop')
  delete bootstrap.__HERMES_AUTH_REQUIRED__
  delete bootstrap.__HERMES_BASE_PATH__
  clearWebappSession()
  document.documentElement.removeAttribute('data-hermes-desktop-host')
  vi.restoreAllMocks()
})

beforeEach(() => {
  window.localStorage.clear()
  bootstrap.__HERMES_BASE_PATH__ = '/hermes'
  seedWebappSession('test-session')
})

it('decodes a filename* value when the RFC 5987 language tag is non-empty', async () => {
  vi.useFakeTimers()
  vi.stubGlobal(
    'fetch',
    vi.fn<typeof fetch>(async () => new Response(new Uint8Array([0x1f, 0x8b]), {
      headers: {
        'content-disposition': "attachment; filename*=UTF-8'en'r%C3%A9sum%C3%A9.tar.gz",
        'content-type': 'application/gzip'
      },
      status: 200
    }))
  )
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:http://localhost/archive-language-tag')
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined)
  const clicked: string[] = []
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    clicked.push(this.download)
  })

  try {
    expect(installBrowserDesktopBridge()).toBe(true)
    await expect(window.hermesDesktop.profile.downloadArchive!('work')).resolves.toEqual({ filename: 'résumé.tar.gz' })
    expect(clicked).toEqual(['résumé.tar.gz'])
  } finally {
    vi.useRealTimers()
  }
})
