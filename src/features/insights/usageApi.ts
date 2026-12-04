import { authHeaders } from '../../lib/auth/session'

export type UsageGroup = {
  name: string
  calls: number
  inputTokens: number
  outputTokens: number
  costUsd: number
  latencyP50Ms: number
  latencyP95Ms: number
}

export type Usage = {
  total: UsageGroup
  byRole: UsageGroup[]
  byModel: UsageGroup[]
  byRun: UsageGroup[]
}

async function failed(res: Response): Promise<Error> {
  let detail = `Request failed (${res.status})`
  try {
    const body = await res.json() as { detail?: unknown; title?: unknown }
    if (typeof body?.detail === 'string') detail = body.detail
    else if (typeof body?.title === 'string') detail = body.title
  } catch { /* keep the default */ }
  return new Error(detail)
}

/** GET /api/v1/usage: what the model calls cost, grouped by task, model and run. */
export async function getUsage(baseUrl: string, fetchImpl: typeof fetch = fetch): Promise<Usage> {
  let res: Response
  try { res = await fetchImpl(`${baseUrl}/api/v1/usage`, { headers: authHeaders() }) }
  catch { throw new Error(`Can't reach Jarvis at ${baseUrl}. Is the API running?`) }
  if (res.status !== 200) throw await failed(res)
  return await res.json() as Usage
}
