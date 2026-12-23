import { useEffect, useRef } from 'react'
import { setState, useStore } from '../lib/store.js'
import LandmarkPanel from './LandmarkPanel.jsx'

/** Every place in the village, and the notes on whichever is chosen. Opened from the button at the top right. */
export default function Drawer() {
  const open = useStore((s) => s.drawerOpen)
  const selected = useStore((s) => s.selected)
  const body = useRef()
  useEffect(() => {
    if (selected) body.current.scrollTop = 0
  }, [selected])
  return (
    <aside id="places" className="drawer" data-open={open} aria-label="Map and places" inert={!open}>
      <button type="button" className="shut" aria-label="Close map and places" onClick={() => setState({ drawerOpen: false })}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" /></svg>
      </button>
      <div ref={body} className="drawer-body">
        <LandmarkPanel />
      </div>
    </aside>
  )
}
