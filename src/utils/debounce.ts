export function debounce<T extends (...args: never[]) => void>(fn: T, ms: number): T {
  let t = 0
  return ((...args: Parameters<T>) => {
    window.clearTimeout(t)
    t = window.setTimeout(() => fn(...args), ms)
  }) as T
}
