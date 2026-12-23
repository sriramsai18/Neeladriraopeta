import { useState } from 'react'
import { FaGithub, FaInstagram, FaLinkedin } from 'react-icons/fa6'
import me from '../config/profile.json'

const ICONS = { linkedin: FaLinkedin, instagram: FaInstagram, github: FaGithub }

/** Who made this. Always open on wide screens; on small ones it folds down to the photo. */
export default function ProfileCard() {
  const [open, setOpen] = useState(false)
  return (
    <aside className="me" data-open={open} aria-label="About the maker">
      <button type="button" className="me-toggle" aria-expanded={open} aria-label={open ? 'Close my details' : `About ${me.name}`} onClick={() => setOpen(!open)}>
        <img src={me.photo} alt="" />
      </button>
      <div className="me-card">
        <img src={me.photo} alt={me.name} />
        <div>
          <h2>{me.name}</h2>
          <p>{me.role}</p>
          <p>{me.degree}</p>
          <ul>
            {me.links.map(({ site, label, url }) => {
              const Icon = ICONS[site]
              return <li key={site}><a href={url} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}><Icon aria-hidden="true" /></a></li>
            })}
          </ul>
        </div>
      </div>
    </aside>
  )
}
