import { useEffect, useState } from 'preact/hooks'
import { useSyncExternalStore } from 'preact/compat'
import { getPatients, isPatientsReady, subscribe } from '../store/patients'
import type { Patient } from '../types'

export function usePatients(): Patient[] {
  return useSyncExternalStore(subscribe, getPatients, getPatients)
}

export function usePatientsReady(): boolean {
  return useSyncExternalStore(subscribe, isPatientsReady, isPatientsReady)
}

export function usePatient(id: string | undefined): Patient | undefined {
  const patients = usePatients()
  return id ? patients.find((p) => p.id === id) : undefined
}

/** Debounced string value */
export function useDebounced(value: string, ms: number): string {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = window.setTimeout(() => setV(value), ms)
    return () => window.clearTimeout(t)
  }, [value, ms])
  return v
}
