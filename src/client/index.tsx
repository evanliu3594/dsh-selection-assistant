/**
 * dsh-selection-assistant — browser half: the 划词助手 settings page.
 *
 * Registers the `settings.section` entry (id `selection-assistant`, order 30)
 * on every DSH release. DSH 0.4.0 and later additionally register
 * `plugins.bundle.config` for the Plugins page Settings tab. Injects the page
 * stylesheet. Components never touch `ctx`: the page and its sections receive
 * `{ t, api }` through the registration's inject face, exactly like the rest
 * of the settings shell.
 *
 * Exports are named-only on purpose: a default export here would make the
 * loader discard this namespace, `inject` included.
 */
import type { Context } from '@deepseek-ai/cordis'
import { api } from './api.ts'
import { en, zh } from './locales.ts'
import { PluginSettingsPage, SettingsPage } from './SettingsPage.tsx'
import { STYLES } from './styles.ts'

/** Services required before this half can register anything. */
export const inject = ['slots', 'locale']

/** Namespace of the browser-side dictionary. */
const NS = 'selection-assistant'

/** The shape of the client services this half uses, declared structurally. */
interface ClientContextLike {
  effect: (callback: () => (() => void) | void, label?: string) => () => void
  locale: {
    register: (ns: string, dictionaries: Record<string, Record<string, string>>) => () => void
    bind: (ns: string) => (key: string, params?: Record<string, unknown>) => string
  }
  slots: {
    inject: (name: string, callback: () => () => void) => () => void
    register: (spec: Record<string, unknown>, component: unknown) => () => void
  }
}

/**
 * Attach the page stylesheet.
 * @returns the disposer removing the style element on unload.
 */
function attachStyles(): () => void {
  const style = document.createElement('style')
  style.textContent = STYLES
  document.head.appendChild(style)
  return () => style.remove()
}

/**
 * Read the DSH release version published in the web boot graph.
 * @returns the release version string, or undefined when absent.
 */
function readReleaseVersion(): string | undefined {
  const boot = (window as unknown as { __DSH_BOOT__?: { release?: { version?: unknown } } }).__DSH_BOOT__
  return typeof boot?.release?.version === 'string' ? boot.release.version : undefined
}

/**
 * Whether this DSH release renders the Plugins page bundle configuration slot.
 * @param version - DSH release version from the boot graph.
 * @returns true for 0.4.x and later, including prereleases.
 */
function usesBundleConfigSlot(version: string | undefined): boolean {
  if (typeof version !== 'string') return false
  const match = /^(\d+)\.(\d+)/.exec(version)
  if (match === null) return false
  const major = Number(match[1])
  const minor = Number(match[2])
  return major > 0 || (major === 0 && minor >= 4)
}

/**
 * Client plugin body.
 * @param ctx - client root context.
 */
export function apply(ctx: Context): void {
  const client = ctx as unknown as ClientContextLike

  client.effect(() => client.locale.register(NS, { zh, en }), 'selection-assistant: dictionaries')
  client.effect(attachStyles, 'selection-assistant: styles')

  const t = client.locale.bind(NS)

  client.slots.inject('settings.section', () => client.slots.register(
    {
      name: 'settings.section',
      id: 'selection-assistant',
      order: 30,
      label: () => t('section'),
      // Declaring the namespace gives every entry the framework's locale seat, so
      // a language switch re-renders this page with fresh copy.
      locale: NS,
      inject: () => ({ t, api }),
    },
    SettingsPage,
  ))

  if (!usesBundleConfigSlot(readReleaseVersion())) return

  client.slots.inject('plugins.bundle.config', () => client.slots.register(
    {
      name: 'plugins.bundle.config',
      key: 'dsh-selection-assistant',
      locale: NS,
      inject: () => ({ t, api }),
    },
    PluginSettingsPage,
  ))
}