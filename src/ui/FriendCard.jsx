import { useEffect, useState } from 'react'
import { FaGithub, FaInstagram, FaLinkedin } from 'react-icons/fa6'
import { FRIENDS_TOURS } from '../config/friends.js'
import me from '../config/profile.json'
import { getState, useStore } from '../lib/store.js'
import './friends.css'

const ICONS = { linkedin: FaLinkedin, instagram: FaInstagram, github: FaGithub }

// Each friend's name, tag, bio, photo and links are under "friend" in src/config/landmarks.json; mine are in src/config/profile.json.
// Photos are in public/friends. To change one, replace its file. Without a photo the card shows initials.
function Photo({ src, name }) {
  const [broken, setBroken] = useState(false)
  if (src && !broken) return <img src={src} alt={name} onError={() => setBroken(true)} />
  const words = name.replace(/\(.*\)/, '').split(' ').filter(Boolean)
  return <span className="initials" aria-hidden="true">{words.slice(0, 2).map((word) => word[0]).join('')}</span>
}

/**
 * The card at a friend's house: up while the Friends Houses Tour stands there, or while the house is chosen anywhere.
 * On that tour my own house shows my card. Everywhere else it is Thathayya's (IdCard.jsx), which stays off this tour.
 */
export default function FriendCard() {
  const id = useStore((s) => (s.entered && !s.moving ? (s.selected ?? s.atPlace) : null))
  const touring = useStore((s) => s.route in FRIENDS_TOURS)
  const place = useStore((s) => s.landmarks.find((l) => l.id === id))
  const [closed, setClosed] = useState(null)
  useEffect(() => setClosed(null), [id]) // it greets the visitor again next time
  // Fetch the photos once the village is up, so no card has to wait for its picture.
  const entered = useStore((s) => s.entered)
  useEffect(() => {
    if (entered) for (const { friend } of getState().landmarks) if (friend?.photo) new Image().src = friend.photo
  }, [entered])
  const mine = touring && id === 'my-house'
  if (closed === id || !(place?.friend || mine)) return null
  const card = mine ? { name: me.name, title: 'My house', tag: me.tag, bio: me.degree, photo: me.photo, links: me.links } : place.friend
  return (
    <aside key={id} className="friend-card" aria-label={`${card.name}, ${card.title}`} style={{ '--trim': mine ? '#7a2d8c' : place.house.trim }}>
      <p className="house">{card.title}</p>
      <button type="button" className="close" aria-label="Close card" onClick={() => setClosed(id)}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
      </button>
      <div className="body">
        <Photo src={card.photo} name={card.name} />
        <div>
          <h2>{card.name}</h2>
          {card.tag && <p className="tag">{card.tag}</p>}
          {card.bio && <p>{card.bio}</p>}
          {card.links?.length > 0 && (
            <ul>
              {card.links.map(({ site, label, url }) => {
                const Icon = ICONS[site]
                return <li key={site}><a href={url} target="_blank" rel="noopener noreferrer" aria-label={`${card.name} on ${label}`} title={label}><Icon aria-hidden="true" /></a></li>
              })}
            </ul>
          )}
        </div>
      </div>
    </aside>
  )
}
