import { useSyncExternalStore } from 'preact/compat'
import { getSession, isAuthReady, subscribe, type Session } from '../store/auth'

export function useAuth(): Session | null {
  return useSyncExternalStore(subscribe, getSession, getSession)
}

export function useAuthReady(): boolean {
  return useSyncExternalStore(subscribe, isAuthReady, isAuthReady)
}
