import { useState } from 'react'

/** Loading, but not seen yet. It keeps a place on the page, because lazy pictures only load once they come near the screen. */
const WAITING = { position: 'absolute', width: 1, height: 1, opacity: 0 }

/** What goes inside a person's round picture: the photo, or the first letter of the name until it has loaded, or without one */
export function PhotoOrInitial({ src, name }) {
  const [seen, setSeen] = useState({}) // what became of a photo: { src, state: 'loaded' | 'failed' }
  const state = seen.src === src ? seen.state : 'waiting' // another photo starts afresh
  const loaded = state === 'loaded'
  return (
    <>
      {(!src || !loaded) && name.charAt(0).toUpperCase()}
      {src && state !== 'failed' && (
        <img
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          style={loaded ? undefined : WAITING}
          onLoad={() => setSeen({ src, state: 'loaded' })}
          onError={() => setSeen({ src, state: 'failed' })}
        />
      )}
    </>
  )
}
