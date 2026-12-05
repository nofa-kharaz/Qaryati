import { AsyncLocalStorage } from 'async_hooks';

export interface RequestContextStore {
  userId: string | null;
}

// Holds data that belongs to the current request only
export const requestContext =
  new AsyncLocalStorage<RequestContextStore>();

// Returns the id of the logged-in user, or null if nobody is logged in
export function getCurrentUserId(): string | null {
  return requestContext.getStore()?.userId ?? null;
}