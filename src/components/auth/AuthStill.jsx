import { StillPicture } from '../site/SiteStill'

/**
 * A full-screen picture with a small form, or with a few words and a button
 * @param strip - a Strip, for what became of the last try
 * @param button - the words on the button that sends the form
 * @param after - a line under the button
 * @param onSubmit - what sends the form; without it there is no form
 */
export function AuthStill({ picture, title, text, strip, button, busy, after, onSubmit, children }) {
  const Words = onSubmit ? 'form' : 'div'
  const form = onSubmit && {
    noValidate: true,
    onSubmit: (e) => {
      e.preventDefault()
      if (!busy) onSubmit()
    },
  }
  return (
    <section className="site-still auth-still" aria-labelledby="auth-title">
      <StillPicture name={picture} />
      <Words className="auth-form" {...form}>
        <h1 id="auth-title">{title}</h1>
        {text && <p>{text}</p>}
        {strip}
        {children}
        {button && <button type="submit" className="site-button" aria-disabled={busy || undefined}>{button}</button>}
        {after && <p className="auth-after">{after}</p>}
      </Words>
    </section>
  )
}
