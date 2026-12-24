import './SiteStill.css'

/** The picture, a tall one in windows that are taller than wide, under a shade that lets words be read on it */
export function StillPicture({ name }) {
  return (
    <picture>
      <source media="(max-aspect-ratio: 1/1)" srcSet={`/images/stills/${name}-tall.webp`} />
      <img src={`/images/stills/${name}-wide.webp`} alt="" fetchPriority="high" />
    </picture>
  )
}

/**
 * A full-screen picture with a few words, for a page that has nothing else to show
 * @param picture - 'phone-booth' | 'darkroom' | 'station'
 * @param large - a short title in very large letters along the bottom, with the buttons beside it
 * @param alert - for something that went wrong, so that it is read out at once
 * @param children - what to do about it: buttons
 * @param note - a line under the buttons
 */
export function SiteStill({ picture, large, alert, title, text, note, children }) {
  return (
    <section className={large ? 'site-still site-still--large' : 'site-still'} aria-labelledby="site-still-title">
      <StillPicture name={picture} />
      <div className="site-still-words">
        <div role={alert ? 'alert' : undefined}>
          <h1 id="site-still-title">{title}</h1>
          <p>{text}</p>
        </div>
        <div className="site-still-actions">{children}</div>
        {note && <p className="site-still-note">{note}</p>}
      </div>
    </section>
  )
}
