import MedicalCross from './MedicalCross.jsx'

/** The card for my grandfather's house. It is drawn only for the landmark that carries a profile. */
export default function HouseProfile({ landmark }) {
  const { elder, comment } = landmark.profile
  const [person, ...title] = landmark.name.split(/(?<=,)\s*/)
  return (
    <>
      <article className="family">
        <div className="doctor">
          <div className="photo elder"><img src={elder.photo} alt={elder.name} /></div>
          <div>
            <MedicalCross />
            <h2>{person} <span>{title.join(' ')}</span></h2>
            <p lang="te">{elder.telugu}</p>
          </div>
        </div>
      </article>
      <p lang="te">{landmark.note}</p>
      {comment && (
        <blockquote className="from-me">
          <p>{comment.text}</p>
          <p className="love">{comment.love}</p>
          <footer>- {comment.by}</footer>
        </blockquote>
      )}
    </>
  )
}
