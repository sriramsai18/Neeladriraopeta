import { useEffect, useState } from 'react'
import { FRIENDS_TOURS } from '../config/friends.js'
import { ROUTES, TOUR } from '../config/tour.js'
import { getState, goTo, goToFriend, goToStop, setMode, setMuted, setPlaying, setState, toggleRoute, useStore } from '../lib/store.js'
import { TRACKS } from '../lib/tour.js'
import ProfileCard from './ProfileCard.jsx'

const touch = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
const move = touch ? 'Swipe up' : 'Scroll'
const zoom = (factor) => window.dispatchEvent(new CustomEvent('village-zoom', { detail: factor }))
const Icon = ({ d, fill }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} fill={fill ? 'currentColor' : 'none'} stroke={fill ? 'none' : 'currentColor'} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" /></svg>
)
const ICONS = {
  play: <Icon fill d="M8 5.2v13.6a.9.9 0 0 0 1.4.8l10.4-6.8a.9.9 0 0 0 0-1.5L9.4 4.4A.9.9 0 0 0 8 5.2z" />,
  pause: <Icon fill d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z" />,
  stops: <Icon d="M6 6h.01M6 12h.01M6 18h.01M10.5 6H20M10.5 12H20M10.5 18H20" />,
  sound: <Icon d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" />,
  muted: <Icon d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5" />,
}

/** Side trips offered at the stop the tour has reached. The stop's name is for screen readers only. */
function TourBar() {
  const stop = useStore((s) => s.tourStop)
  const route = useStore((s) => s.route)
  const playing = useStore((s) => s.playing)
  const track = TRACKS[route ?? 'main']
  const side = route ? null : TOUR[stop]?.route
  const last = stop === track.stops.length - 1
  const friends = FRIENDS_TOURS[route]
  let label = track.stops[stop]?.name
  if (!playing && stop === 0) label = route ? `${label}: ${move.toLowerCase()} to go on` : `${move} to tour the village`
  return (
    <div className="tourbar">
      <p aria-live="polite">{label}</p>
      {!playing && side && <button type="button" onClick={() => toggleRoute(side)}>{ROUTES[side].offer}</button>}
      {!playing && friends && last && <button type="button" onClick={() => goToFriend(friends.other)}>Friends tour the other way</button>}
      {!playing && route && (stop === 0 || last) && <button type="button" onClick={() => goToStop((friends ?? ROUTES[route]).back)}>Back to the village tour</button>}
    </div>
  )
}

/** The village tour's stops, with the routes by the Sivalayam. */
function VillageStops() {
  const stop = useStore((s) => s.tourStop)
  const route = useStore((s) => s.route)
  const view = useStore((s) => s.view.id)
  const mode = useStore((s) => s.mode)
  const on = (view === 'tour' && mode === 'tour') || view.startsWith('stop:') || view === 'overview'
  return (
    <>
      <ol className="line">
        {TOUR.map(({ name }, i) => (
          <li key={name}><button type="button" aria-current={on && !route && stop === i ? 'step' : undefined} onClick={() => goToStop(i)}>{name}</button></li>
        ))}
      </ol>
      <div className="siva">
        <button type="button" aria-current={view === 'landmark:shivalayam' ? 'step' : undefined} onClick={() => goTo('landmark:shivalayam')}>Sivalayam</button>
        <p>Follow a route there and on to the celebrations</p>
        <div>
          {Object.entries(ROUTES).map(([id, { short }]) => (
            <button key={id} type="button" aria-pressed={route === id} onClick={() => toggleRoute(id)}>{short}</button>
          ))}
        </div>
      </div>
    </>
  )
}

/** The Friends Houses Tour. Forward and Reverse start from the first house that way; any house can be jumped to. */
function FriendsStops() {
  const stop = useStore((s) => s.tourStop)
  const route = useStore((s) => s.route)
  const way = route in FRIENDS_TOURS ? route : 'friends'
  return (
    <>
      <div className="ways" role="group" aria-label="Direction">
        {Object.entries(FRIENDS_TOURS).map(([id, { short }]) => (
          <button key={id} type="button" aria-pressed={route === id} onClick={() => goToFriend(id)}>{short}</button>
        ))}
      </div>
      <ol className="line">
        {TRACKS[way].stops.map(({ name }, i) => (
          <li key={name}><button type="button" aria-current={route === way && stop === i ? 'step' : undefined} onClick={() => goToFriend(way, i)}>{name}</button></li>
        ))}
      </ol>
    </>
  )
}

/** Both tours, with every stop one tap away. */
function Stops() {
  const [friends, setFriends] = useState(() => getState().route in FRIENDS_TOURS)
  return (
    <div className="stops" id="stops">
      <div className="stops-head">
        <div className="tour-tabs" role="group" aria-label="Tour">
          <button type="button" aria-pressed={!friends} onClick={() => setFriends(false)}>Village tour</button>
          <button type="button" aria-pressed={friends} onClick={() => setFriends(true)}>Friends houses</button>
        </div>
        <button type="button" className="shut" aria-label="Close the list of stops" onClick={() => setState({ stopsOpen: false })}><Icon d="M6 6l12 12M18 6L6 18" /></button>
      </div>
      {friends ? <FriendsStops /> : <VillageStops />}
    </div>
  )
}

/** How to explore, shown for a few seconds when that mode is chosen. */
function ExploreHint() {
  const [show, setShow] = useState(true)
  useEffect(() => {
    const timer = setTimeout(() => setShow(false), 5200)
    return () => clearTimeout(timer)
  }, [])
  return show && <p className="hint-toast" role="status">{touch ? 'Drag to move, pinch to zoom, tap a pin or double-tap a place to go there' : 'Drag to turn, right-drag to move, scroll to zoom, click a pin to go there'}</p>
}

export default function Hud() {
  const mode = useStore((s) => s.mode)
  const playing = useStore((s) => s.playing)
  const open = useStore((s) => s.stopsOpen)
  const muted = useStore((s) => s.muted)
  const moving = useStore((s) => s.moving)
  if (moving) return null
  return (
    <div className="hud" data-playing={playing}>
      <ProfileCard />
      <div className="centre">
        {open && <Stops />}
        {mode === 'tour' ? <TourBar /> : <ExploreHint />}
        <div className="dock">
          <button type="button" className="play" onClick={() => setPlaying(!playing)}>
            {playing ? ICONS.pause : ICONS.play}<span>{playing ? 'Pause' : 'Play tour'}</span>
          </button>
          <button type="button" className="open-stops" aria-expanded={open} aria-controls="stops" onClick={() => setState({ stopsOpen: !open })}>{ICONS.stops}<span>Stops</span></button>
          <div className="mode" role="group" aria-label="Tour mode">
            <button type="button" aria-pressed={mode === 'tour'} onClick={() => setMode('tour')}><i>Scroll</i> tour</button>
            <button type="button" aria-pressed={mode === 'explore'} onClick={() => setMode('explore')}><i>Free</i> explore</button>
          </div>
        </div>
      </div>
      <div className="side">
        <button type="button" aria-label={muted ? 'Turn sound on' : 'Turn sound off'} aria-pressed={!muted} onClick={() => setMuted(!muted)}>{muted ? ICONS.muted : ICONS.sound}</button>
        <div role="group" aria-label="Zoom">
          <button type="button" aria-label="Zoom in" onClick={() => zoom(0.73)}>+</button>
          <button type="button" aria-label="Zoom out" onClick={() => zoom(1.35)}>−</button>
        </div>
      </div>
    </div>
  )
}
