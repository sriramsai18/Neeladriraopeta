import { LIGHTING } from '../config/lighting.js'
import { hud } from '../lib/hud.js'
import { nextLight, setState, toggleGrid, toggleOverhead, useStore } from '../lib/store.js'

const Icon = ({ children }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
)
const MOOD = {
  day: <Icon><path d="M3 18.5h18M6.5 18.5a5.5 5.5 0 0 1 11 0" fill="#ffb52e" /><path d="M12 9.5V3.5M9.3 6 12 3.3 14.7 6M4.6 12.4l1.5 1.2M19.4 12.4l-1.5 1.2" /></Icon>,
  golden: <Icon><circle cx="12" cy="11" r="4.4" fill="#ff8f1f" /><path d="M12 2.8v1.4M4.8 5.6l1 1M19.2 5.6l-1 1M2.8 12.4h1.5M19.7 12.4h1.5M3 18.6h18M7 21.4h10" /></Icon>,
  evening: <Icon><path d="M19.6 14.4A8 8 0 1 1 10.2 4.2a6.4 6.4 0 0 0 9.4 10.2z" fill="#8fa6e6" /><path d="M17.5 4v3.4M15.8 5.7h3.4" /></Icon>,
}
const PLACES = <Icon><path d="M9 4 3.5 6.4v13.4L9 17.4l6 2.4 5.5-2.4V4L15 6.4z M9 4v13.4M15 6.4v13.4" /></Icon>
const GRID = <Icon><path d="M4 4h16v16H4zM4 9.3h16M4 14.7h16M9.3 4v16M14.7 4v16" /></Icon>

/** Top right, from the top: places, time of day, the grid, and the compass. */
export default function Tools() {
  const open = useStore((s) => s.drawerOpen)
  const light = useStore((s) => s.light)
  const grid = useStore((s) => s.grid)
  const overhead = useStore((s) => s.view.id === 'plan')
  const notice = useStore((s) => s.notice)
  return (
    <div className="tools">
      <button type="button" className="tool places-button" aria-expanded={open} aria-controls="places" onClick={() => setState({ drawerOpen: !open, stopsOpen: false, playing: false })}>
        {PLACES}<span>Map and places</span>
      </button>
      <button type="button" className="tool" aria-label={`Time of day: ${LIGHTING[light].label}. Tap to change`} onClick={nextLight}>
        {MOOD[light]}<span>{LIGHTING[light].label}</span>
      </button>
      <button type="button" className="tool" aria-pressed={grid} aria-label="Grid" onClick={toggleGrid}>{GRID}<span>Grid</span></button>
      <button type="button" className="tool" aria-pressed={overhead} aria-label={overhead ? 'Back to the angled view' : 'Look straight down'} onClick={toggleOverhead}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <g ref={(el) => (hud.needle = el)} style={{ transformOrigin: '12px 12px' }}>
            <path d="M12 4 15 12H9z" fill="#d3122e" /><path d="M12 20 9 12h6z" fill="currentColor" />
          </g>
        </svg>
        <span>{overhead ? 'Angled view' : 'Straight down'}</span>
      </button>
      {notice && <p key={notice.at} className="notice" role="status">{notice.text}</p>}
    </div>
  )
}
