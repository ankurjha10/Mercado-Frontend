import { API_BASE_URL } from './config'

export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }

  get isUnreachable() {
    return this.status === 0
  }

  get isNotFound() {
    return this.status === 404
  }
}

export interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  token?: string | null
  body?: unknown
}

export async function apiRequest<T>(
  path: string,
  { token, body, headers, ...init }: ApiRequestOptions = {},
): Promise<T> {
  const requestHeaders = new Headers(headers)
  if (token) requestHeaders.set('Authorization', `Bearer ${token}`)

  let payload: BodyInit | undefined
  if (body instanceof FormData) {
    payload = body
  } else if (body !== undefined) {
    requestHeaders.set('Content-Type', 'application/json')
    payload = JSON.stringify(body)
  }

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: requestHeaders,
      body: payload,
      cache: 'no-store',
    })
  } catch {
    throw new ApiError(
      `Cannot reach the Mercado API at ${API_BASE_URL}. Make sure the backend is running.`,
      0,
    )
  }

  if (!response.ok) {
    throw new ApiError(await readErrorMessage(response), response.status)
  }

  if (response.status === 204) return undefined as T
  const text = await response.text()
  if (!text) return undefined as T
  try {
    return JSON.parse(text) as T
  } catch {
    // Some endpoints (for example image upload) answer with plain text rather than JSON.
    return text as T
  }
}

export function describeApiError(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 401) return 'Your session has expired. Sign in again to continue.'
    if (error.status === 403) return 'Your account does not have permission for this action.'
    return error.message
  }
  return error instanceof Error ? error.message : 'Something went wrong. Try again.'
}

async function readErrorMessage(response: Response) {
  const fallback = `Request failed with status ${response.status}.`
  try {
    const data = (await response.json()) as { message?: unknown; error?: unknown }
    if (typeof data.message === 'string' && data.message) return data.message
    if (typeof data.error === 'string' && data.error) return data.error
    return fallback
  } catch {
    return fallback
  }
}
