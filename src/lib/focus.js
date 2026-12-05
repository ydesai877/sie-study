import { useEffect } from 'react'

// Focus mode: while a question session is on screen, hide the left menu and show a
// calm, centered layout. The CSS lives in index.css under "html.focus".
export function useFocusMode(on = true) {
  useEffect(() => {
    if (!on) return
    document.documentElement.classList.add('focus')
    return () => document.documentElement.classList.remove('focus')
  }, [on])
}
