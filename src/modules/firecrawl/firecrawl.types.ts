// Types for the firecrawl module's service and tool results.

/** A trimmed web search hit. */
export interface WebSearchHit {
  title: string
  url: string
  snippet: string
}

/** A trimmed description of a structured data tool, enough to call it. */
export interface DataToolSummary {
  provider: string
  capability: string
  description: string
  creditsCost?: number
  perRecord?: boolean
  options: Array<{ name: string; type: string; required?: boolean }>
  requiresOneOf?: string[][]
  exampleRequest?: Record<string, unknown>
}

/** Result of running one data tool; either data or an error message. */
export interface DataToolRun {
  provider: string
  capability: string
  data?: unknown
  error?: string
  truncated?: boolean
}

/** Input needed to run a data tool. */
export interface DataToolCall {
  provider: string
  capability: string
  options?: Record<string, unknown>
}
