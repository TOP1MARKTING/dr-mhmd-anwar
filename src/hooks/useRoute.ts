import { useEffect, useState, useCallback } from 'preact/hooks'

export type Route =
  | { name: 'list' }
  | { name: 'patient'; id: string }

function parse(): Route {
  const path = location.pathname.replace(/\/+$/, '') || '/'
  const m = path.match(/^\/patient\/([^/]+)$/)
  if (m) return { name: 'patient', id: decodeURIComponent(m[1]) }
  return { name: 'list' }
}

export function useRoute() {
  const [route, setRoute] = useState<Route>(parse)

  useEffect(() => {
    const onPop = () => setRoute(parse())
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const navigate = useCallback((to: Route) => {
    const url = to.name === 'list' ? '/' : `/patient/${encodeURIComponent(to.id)}`
    if (url !== location.pathname) {
      history.pushState(null, '', url)
      setRoute(to)
    }
  }, [])

  return { route, navigate }
}
