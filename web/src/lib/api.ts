import createClient, { type Middleware } from 'openapi-fetch'

import { type AuthClient, authClient } from './auth'
import { ApiError } from './errors'
import { notifySessionExpired } from './session'
import type { components, paths } from '@/types/api'

export { ApiError, errorMessageOf, isNotFound } from './errors'

/**
 * Sends the signed-in user's access token with every request (refreshed first when it is about
 * to expire), and reports a 401 to a request that carried one as an expired session: the API
 * rejected the token.
 */
export function authMiddleware(auth: Pick<AuthClient, 'getAccessToken'>): Middleware {
  return {
    async onRequest({ request }) {
      const token = await auth.getAccessToken()
      if (token) request.headers.set('Authorization', `Bearer ${token}`)
      return request
    },
    onResponse({ request, response }) {
      if (response.status === 401 && request.headers.has('Authorization')) notifySessionExpired()
      return response
    },
  }
}

// The typed client for the Rails API. Paths and types come from openapi/openapi.yaml
// (`pnpm generate:api`); the base URL is the contract's `servers.url`, proxied by Vite.
export const api = createClient<paths>({ baseUrl: '/api' })
api.use(authMiddleware(authClient))

export type Task = components['schemas']['Task']
export type TaskStatus = components['schemas']['TaskStatus']
export type ValidationIssue = components['schemas']['ValidationIssue']
export type Me = components['schemas']['Me']
type CreateTask = components['schemas']['CreateTask']
type UpdateTask = components['schemas']['UpdateTask']

type ErrorBody = { error?: string; issues?: ValidationIssue[] }

/**
 * The data of a successful openapi-fetch result, or an ApiError built from the error body. Network
 * failures reject earlier with fetch's TypeError.
 */
export function unwrap<T>(result: { data?: T; error?: unknown; response: Response }): T {
  if (result.error !== undefined || !result.response.ok) {
    const body = (result.error ?? {}) as ErrorBody
    throw new ApiError(
      body.error ?? result.response.statusText,
      result.response.status,
      body.issues ?? [],
    )
  }
  return result.data as T
}

// The task endpoints. Each resolves with the response data or throws ApiError.

export async function getMe(): Promise<Me> {
  return unwrap(await api.GET('/me'))
}

export async function listTasks(): Promise<Task[]> {
  return unwrap(await api.GET('/tasks'))
}

export async function getTask(id: string): Promise<Task> {
  return unwrap(await api.GET('/tasks/{id}', { params: { path: { id } } }))
}

export async function createTask(body: CreateTask): Promise<Task> {
  return unwrap(await api.POST('/tasks', { body }))
}

export async function updateTask(id: string, body: UpdateTask): Promise<Task> {
  return unwrap(await api.PUT('/tasks/{id}', { params: { path: { id } }, body }))
}

export async function deleteTask(id: string): Promise<void> {
  unwrap(await api.DELETE('/tasks/{id}', { params: { path: { id } } }))
}
