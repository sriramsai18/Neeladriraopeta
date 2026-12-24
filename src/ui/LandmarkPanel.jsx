import { landmarkPosition, toLatLon } from '../lib/geo.js'
import { selectLandmark, toggleMoving, toggleRoute, useStore } from '../lib/store.js'
import { CATEGORY_COLOR } from '../scene/Landmarks.jsx'
import { ROUTES } from '../config/tour.js'
import HouseProfile from './HouseProfile.jsx'

const SOURCE = {
  map: 'Position read from the map.',
  approximate: 'Position is a guess. Move it to the right spot.',
  resident: 'Placed as described by someone from the village.',
  marked: 'Placed from the mark on the map.',
  layout: 'Part of the imagined festival layout.',
  edited: 'You placed this pin.',
}

/** The ways by the Sivalayam. */
function Routes() {
  const route = useStore((s) => s.route)
  return (
    <div className="buttons">
      {Object.entries(ROUTES).map(([id, { name }]) => (
        <button key={id} type="button" aria-pressed={route === id} onClick={() => toggleRoute(id)}>{name}</button>
      ))}
    </div>
  )
}

function Inspector({ landmark }) {
  const moving = useStore((s) => s.moving === landmark.id)
  const { lat, lon } = toLatLon(...landmarkPosition(landmark))
  const fixed = landmark.lat == null
  return (
    <section className="inspector" style={{ '--pin': CATEGORY_COLOR[landmark.category] }}>
      <button type="button" className="back" onClick={() => selectLandmark(null)}>All places</button>
      {landmark.profile ? (
        <HouseProfile landmark={landmark} />
      ) : (
        <>
          <h2>{landmark.name}</h2>
          <p className="telugu" lang="te">{landmark.telugu}</p>
          <p>{landmark.note}</p>
        </>
      )}
      {landmark.id === 'shivalayam' && <Routes />}
      <p className={landmark.positionSource === 'approximate' ? 'source guess' : 'source'}>
        {SOURCE[landmark.positionSource]} <span className="coords">{lat.toFixed(5)}, {lon.toFixed(5)}</span>
      </p>
      <div className="buttons">
        <button type="button" onClick={() => selectLandmark(landmark.id, true)}>Fly here</button>
        {!fixed && <button type="button" aria-pressed={moving} onClick={() => toggleMoving(landmark.id)}>{moving ? 'Cancel move' : 'Move pin'}</button>}
      </div>
    </section>
  )
}

/** The village's own places. My friends' houses are not listed: they have their own tour and cards. */
export default function LandmarkPanel() {
  const all = useStore((s) => s.landmarks)
  const landmarks = all.filter((l) => !l.friend)
  const selected = useStore((s) => s.selected)
  const current = landmarks.find((l) => l.id === selected)
  if (current) return <Inspector key={current.id} landmark={current} />
  return (
    <section>
      <h2>Places</h2>
      <ul className="places">
        {landmarks.map((l) => (
          <li key={l.id}>
            <button type="button" style={{ '--pin': CATEGORY_COLOR[l.category] }} onClick={() => selectLandmark(l.id, true)}>
              <span>{l.label ?? l.name}</span>
              {l.positionSource === 'approximate' && <small>position to confirm</small>}
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
