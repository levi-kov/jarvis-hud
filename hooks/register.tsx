import { atom, read, update } from 'claude-code'
import type { Register, ThemeSetArgs } from 'claude-code'

import type { LogEntry, Stats } from '../types'
import { makeColors } from './make-colors.js'
import { ORB_ACTIVE, ORB_IDLE, SCENE } from './orb'

const PANE = 'holo-hud'
const ORANGE = '#ff8a1f'
const AMBER = '#ffb347'

const stats = atom({ plugin: 'holo-hud', key: 'stats' } as const, {
  turns: 0,
  tools: 0,
  lastSeconds: 0,
  isWorking: false,
} satisfies Stats)
const log = atom({ plugin: 'holo-hud', key: 'log' } as const, [], { shape: 'log-1' })

// A dark-only look: deep burnt-orange surfaces with a neon orange accent.
const { theme, problems } = makeColors({
  label: 'Holo HUD',
  only: 'dark',
  roles: { accent: ORANGE, danger: '#ff4d3d', success: '#5fd08a', warning: '#ffc400', pro: '#38c6d9' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#1c0d03',
        'surface-1': '#241206',
        'surface-2': '#2b1708',
        'surface-3': '#2f1a09',
        'text-primary': '#ffe9d1',
        'text-secondary': '#e0bd97',
        'text-muted': '#c9a37a',
      },
    },
  },
})

const BASE: ThemeSetArgs = {
  colors: theme,
  overrideColorScheme: 'dark',
  backdrop: { scene: 'orb', glass: { blur: 0, tint: '#1f0d02', opacity: 0.3 } },
}

const LOOK: ThemeSetArgs = {
  ...BASE,
  style: {
    Heading: { fontFamily: ['mono'], letterSpacing: 1.5, color: AMBER },
    UserMessage: {
      color: '#ffe9d1',
      backgroundColor: '#3d1d05',
      borderColor: ORANGE,
      borderWidth: 1,
      radius: 4,
      paddingX: 14,
      paddingY: 10,
      shadow: { x: 0, y: 0, blur: 20, color: '#ff8a1f99' },
    },
    ToolUse: { color: AMBER, fontFamily: ['mono'] },
  },
}

const statusText = (s: Stats): string =>
  s.isWorking ? `◉ JARVIS · processing · ${s.tools} ops` : `◉ JARVIS · online · ${s.tools} ops`

export const register: Register = on => {
  let startedAt = 0

  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }

    try {
      await $.theme.set(LOOK)
    } catch (error) {
      $.ui.log(String(error))
      await $.theme.set(BASE)
    }

    await $.command.register({ name: 'hud', description: 'Open the JARVIS pane' })
    void $.ui.open({ id: PANE, title: 'JARVIS' })
    $.ui.status(statusText(await read($, stats)))

    return next(e)
  })

  on('command.run', { command: 'hud' }, async $ => {
    await $.ui.open({ id: PANE, title: 'JARVIS' })

    return { text: 'JARVIS online.' }
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }

    const { Shader, Svg } = $.ui.resolve(e)

    // The globe plays on the GPU over the scene; where it cannot, the scene
    // shows alone.
    return (
      <Shader module="./globe.ts">
        <Svg source={SCENE} alt="A glowing orange 3D globe of traces over a neon grid" isInteractive />
      </Shader>
    )
  })

  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) {
      startedAt = await $.clock.now()
      const now = await update($, stats, s => ({ ...s, isWorking: true }))
      $.ui.status(statusText(now ?? (await read($, stats))))
    }

    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined) {
      const seconds = startedAt === 0 ? 0 : Math.round(((await $.clock.now()) - startedAt) / 1000)
      await update($, stats, s => ({ ...s, isWorking: false, turns: s.turns + 1, lastSeconds: seconds }))
      $.ui.status(statusText(await read($, stats)))
    }

    return next(e)
  })

  // Tracking never stands in a tool's way: a failure here lets the call run.
  on('tool.call', async ($, e, next) => {
    const entry: LogEntry = { id: e.tool_use_id, tool: e.tool, isDone: false }

    try {
      await update($, log, list => [...list, entry].slice(-50))
      await update($, stats, s => ({ ...s, tools: s.tools + 1 }))
    } catch (error) {
      $.ui.log(String(error))
    }

    const ran = await next(e)

    try {
      await update($, log, list => list.map(one => (one.id === entry.id ? { ...one, isDone: true } : one)))
    } catch (error) {
      $.ui.log(String(error))
    }

    return ran
  }).catch(($, e, next) => next(e))

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) {
      return next(e)
    }

    const { Box, Text } = $.ui.resolve(e)
    const s = await read($, stats)
    const isWorking = e.props.isWorking || s.isWorking

    return (
      <Box>
        <Text color={ORANGE} bold>
          ◉ JARVIS · {isWorking ? 'PROCESSING' : 'ONLINE'}
        </Text>
        <Text dimColor>
          {'  '}turns {s.turns} · ops {s.tools}
          {s.turns > 0 ? ` · last ${s.lastSeconds}s` : ''}
        </Text>
      </Box>
    )
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text } = $.ui.resolve(e)
    const s = await read($, stats)
    const list = await read($, log)
    let orb = null

    if (e.surface === 'desktop' || e.surface === 'mobile') {
      const { Svg } = $.ui.resolve(e)
      orb = <Svg source={s.isWorking ? ORB_ACTIVE : ORB_IDLE} alt="A glowing orange holographic sphere around the AP3X logo" isInteractive />
    }

    return (
      <Box flexDirection="column">
        {orb}
        <Text color={AMBER} bold>
          J · A · R · V · I · S
        </Text>
        <Text color={ORANGE} bold>
          {s.isWorking ? '◉ PROCESSING REQUEST' : '◉ ALL SYSTEMS ONLINE'}
        </Text>
        <Text> </Text>
        <Text color={AMBER}>SESSION</Text>
        <Text>Turns completed   {s.turns}</Text>
        <Text>Operations run    {s.tools}</Text>
        <Text>Last turn         {s.turns > 0 ? `${s.lastSeconds}s` : '—'}</Text>
        <Text> </Text>
        <Text color={AMBER}>ACTIVITY</Text>
        {list.length === 0 && <Text dimColor>Standing by.</Text>}
        {list.slice(-12).map(entry => (
          <Text dimColor={entry.isDone}>
            {entry.isDone ? '✓' : '▸'} {entry.tool}
          </Text>
        ))}
      </Box>
    )
  })
}
