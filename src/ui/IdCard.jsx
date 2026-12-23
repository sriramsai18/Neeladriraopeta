import { useEffect, useState } from 'react'
import places from '../config/landmarks.json'
import { TOUR } from '../config/tour.js'
import { setState, useStore } from '../lib/store.js'
import MedicalCross from './MedicalCross.jsx'

// Fetched and decoded during the opening screen (index.html preloads it), so the card never waits for his photo.
const portrait = new Image()
portrait.src = places.landmarks.find((l) => l.id === 'my-house').profile.elder.photo
portrait.decode?.().catch(() => {})

const HOUSE_STOP = TOUR.findIndex((t) => t.landmark === 'my-house')

/** My grandfather's card. It is up only while the camera stands at his house, or while the house itself is chosen, and goes the moment the tour moves on.
 *  It also makes way while the panel shows the same details. */
export default function IdCard() {
  const house = useStore((s) => s.landmarks.find((l) => l.id === 'my-house'))
  const here = useStore((s) => s.entered && !s.moving && !s.route && !(s.drawerOpen && s.selected === 'my-house') && (s.atStop === HOUSE_STOP || s.selected === 'my-house'))
  const [closed, setClosed] = useState(false)
  useEffect(() => {
    if (!here) setClosed(false) // it greets the visitor again next time
  }, [here])
  if (!here || closed) return null
  const { elder } = house.profile
  return (
    <aside className="idcard" aria-label={`${elder.name}, ${elder.profession}`}>
      <button type="button" className="close" aria-label="Close card" onClick={() => setClosed(true)}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
      </button>
      <p className="band"><MedicalCross /> {elder.initials}</p>
      <img src={elder.photo} decoding="sync" alt={elder.name} />
      <div className="who">
        <h2>{elder.name}</h2>
        <p lang="te">{elder.telugu}</p>
        <p className="job">{elder.profession}</p>
        <p className="place">{elder.place}</p>
        <button type="button" className="more" onClick={() => setState({ selected: house.id, drawerOpen: true, playing: false })}>More details</button>
      </div>
    </aside>
  )
}
