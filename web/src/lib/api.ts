import createClient from 'openapi-fetch'

import type { components, paths } from '@/types/api'

// The typed client for the Rails API. Paths and types come from openapi/openapi.yaml
// (`pnpm generate:api`); the base URL is the contract's `servers.url`, proxied by Vite.
export const api = createClient<paths>({ baseUrl: '/api' })

export type Task = components['schemas']['Task']
export type TaskStatus = components['schemas']['TaskStatus']
export type ValidationIssue = components['schemas']['ValidationIssue']
type CreateTask = components['schemas']['CreateTask']
type UpdateTask = components['schemas']['UpdateTask']

/** An error response from the API (its English `error`), with the validation issues of a 400. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly issues: readonly ValidationIssue[] = [],
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404
}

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

/**
 * The English message to show for a failed request (translated where it is shown): the server's
 * fault, an unreachable server, or anything else.
 */
export function errorMessageOf(error: unknown): string {
  if (error instanceof ApiError && error.status >= 500) {
    return 'The server ran into a problem. Please try again.'
  }
  if (error instanceof TypeError) {
    return 'Could not reach the server. Check your connection and try again.'
  }
  return 'An unexpected error occurred. Please try again.'
}

// The task endpoints. Each resolves with the response data or throws ApiError.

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
