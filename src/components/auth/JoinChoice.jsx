import { Link } from 'react-router-dom'

const SIDES = [
  {
    role: 'creator',
    picture: '/images/stills/station-tall.webp',
    wide: '/images/stills/station-wide.webp',
    title: 'I’m making a film',
    text: 'Post your project and find your crew.',
    button: 'Join as a Creator',
  },
  {
    role: 'collaborator',
    picture: '/images/stills/moon-wide.webp',
    title: 'I work on films',
    text: 'Find roles and build your credits.',
    button: 'Join as a Collaborator',
  },
]

/** Two halves of the screen, one for each kind of account */
export function JoinChoice() {
  return (
    <div className="join-choice">
      <h1 className="sr-only">Join FrameWork</h1>
      {SIDES.map(({ role, picture, wide, title, text, button }) => (
        <section key={role} className="join-side" data-role={role} aria-labelledby={`join-${role}`}>
          <picture>
            {/* In windows taller than wide the halves lie on top of each other */}
            {wide && <source media="(max-aspect-ratio: 1/1)" srcSet={wide} />}
            <img src={picture} alt="" fetchPriority="high" />
          </picture>
          <div>
            <h2 id={`join-${role}`}>{title}</h2>
            <p>{text}</p>
            <Link to={`/register?as=${role}`} className="site-button">{button}</Link>
          </div>
        </section>
      ))}
    </div>
  )
}
