// Business logic for the firecrawl module: web search, page reading and structured data tools.

import Firecrawl from 'firecrawl'
import { requireEnv } from '../../shared/config/env.js'
import {
  DEFAULT_WEB_RESULT_LIMIT,
  DISCOVERED_TOOL_LIMIT,
  ENV_FIRECRAWL_API_KEY,
  MAX_PAGE_CHARS,
  MAX_RESULT_CHARS
} from './firecrawl.constants.js'
import type { DataToolCall, DataToolRun, DataToolSummary, WebSearchHit } from './firecrawl.types.js'
import { limitJson, truncateText } from '../../shared/utils/truncate.js'

/** Lazily created client, so importing this file never requires the key. */
let client: Firecrawl | undefined

/**
 * Returns the shared Firecrawl client, creating it on first use.
 * @returns A configured Firecrawl client.
 * @throws If FIRECRAWL_API_KEY is not set.
 */
const getClient = (): Firecrawl => {
  client ??= new Firecrawl({ apiKey: requireEnv(ENV_FIRECRAWL_API_KEY) })
  return client
}

/**
 * Searches the live web.
 * @param query - What to look for.
 * @param limit - Number of results to return.
 * @returns Trimmed hits with title, url and a relevant snippet.
 */
export const searchWeb = async (
  query: string,
  limit: number = DEFAULT_WEB_RESULT_LIMIT
): Promise<WebSearchHit[]> => {
  // Web only: data tools are discovered separately via findDataTools
  const data = await getClient().search(query, { sources: ['web'], limit })
  return (data.web ?? []).map((hit) => {
    // Results are either plain search hits or full documents, depending on options
    const item = hit as { url?: string; title?: string; description?: string; metadata?: { sourceURL?: string; title?: string } }
    return {
      title: item.title ?? item.metadata?.title ?? '',
      url: item.url ?? item.metadata?.sourceURL ?? '',
      snippet: truncateText(item.description ?? '', 600)
    }
  })
}

/**
 * Reads one page as markdown.
 * @param url - The page address.
 * @returns The page markdown, shortened to fit the model's context.
 */
export const readPage = async (url: string): Promise<{ url: string; markdown: string }> => {
  const doc = await getClient().scrape(url, { formats: ['markdown'], onlyMainContent: true })
  return { url, markdown: truncateText(doc.markdown ?? '', MAX_PAGE_CHARS) }
}

/**
 * Finds structured data tools (listings, prices, availability, odds, reviews...) for a request.
 * @param query - The customer's request in plain words, keeping location and constraints.
 * @returns Slim tool contracts: how to call each tool and what it needs.
 */
export const findDataTools = async (query: string): Promise<DataToolSummary[]> => {
  // "full" returns the input contract, so no second lookup is needed before running a tool
  const data = await getClient().search(query, { sources: ['alexandria'], toolDetail: 'full', limit: DISCOVERED_TOOL_LIMIT })
  return (data.tools ?? []).slice(0, DISCOVERED_TOOL_LIMIT).map((tool) => ({
    provider: tool.provider,
    capability: tool.capability,
    description: tool.description,
    creditsCost: tool.creditsCost,
    perRecord: tool.perRecord,
    options: (tool.options ?? []).map(({ name, type, required }) => ({ name, type, required })),
    requiresOneOf: tool.requiresOneOf,
    exampleRequest: tool.example?.request
  }))
}

/**
 * Runs one structured data tool using the inputs from its contract.
 * @param call - Provider, capability and options.
 * @returns The tool's data (size-limited), or an error message the model can react to.
 */
export const runDataTool = async (call: DataToolCall): Promise<DataToolRun> => {
  const { provider, capability, options } = call
  const result = await getClient().scrape({ alexandria: { provider, capability, options } })
  const item = result.alexandria[0]
  // Each call reports its own error; the outer request can succeed while a tool fails
  if (!item || item.error) {
    return { provider, capability, error: item?.error?.message ?? 'The tool returned no result.' }
  }
  const { value, truncated } = limitJson(item.data, MAX_RESULT_CHARS)
  return { provider, capability, data: value, truncated }
}
