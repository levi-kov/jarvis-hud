export type Stats = { turns: number; tools: number; lastSeconds: number; isWorking: boolean }
export type LogEntry = { id: string; tool: string; isDone: boolean }

declare module 'claude-code' {
  interface PluginState {
    'holo-hud': { stats: Stats; log: Shaped<LogEntry[]> }
  }
}
