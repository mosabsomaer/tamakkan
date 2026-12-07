import { hc } from 'hono/client'
import type { AppType } from '@/server/routers'

// Typed client for our own Hono API: paths, request bodies and responses all
// come from server/routers, so a renamed field is a type error here.
export const api = hc<AppType>('/').api
