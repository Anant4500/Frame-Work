import { useCallback, useEffect, useRef, useState } from 'react'
import { useScreenFit } from './useScreenFit'

const FEWEST_LINES = 3

/**
 * Makes a section fit one screen: smaller type for its text first, then fewer lines with "Read more".
 * Sets data-size and data-cut on the box, and --lines, which the CSS uses.
 */
function fold(section, box, words, sizes) {
  const setLines = (lines) => box.style.setProperty('--lines', String(lines))

  // When something else already makes the section taller than the screen (a long list of details),
  // the text may be as tall as that, and no more
  const smallest = sizes[sizes.length - 1]
  let fewest = parseInt(getComputedStyle(box).getPropertyValue('--fewest-lines'), 10) || FEWEST_LINES
  box.dataset.size = smallest
  box.dataset.cut = ''
  setLines(fewest)
  const limit = Math.max(Math.ceil(parseFloat(getComputedStyle(section).minHeight)), section.offsetHeight)
  const fits = () => section.offsetHeight <= limit

  delete box.dataset.cut
  for (const size of sizes) {
    box.dataset.size = size
    if (fits()) return
  }

  let most = Math.max(fewest, Math.ceil(words.scrollHeight / parseFloat(getComputedStyle(words).lineHeight)))
  box.dataset.cut = ''
  while (fewest < most) {
    const lines = Math.ceil((fewest + most) / 2)
    setLines(lines)
    if (fits()) fewest = lines
    else most = lines - 1
  }
  setLines(fewest)
}

/**
 * A text that is shown as far as its screen has room for it, with a button for the rest
 * @param sectionRef - the element that should not become taller than its min-height. Where that is 0, as on phones,
 *   the CSS says with --fewest-lines how many lines there are always room for.
 * @param boxRef - holds the text and the button
 * @param wordsRef - only the text
 * @param sizes - names for the type sizes it may have, largest first
 * @param content - when this changes, the text is fitted again
 * @returns whether all of it is shown, and a function to change that
 */
export function useFoldedText({ sectionRef, boxRef, wordsRef, sizes, content }) {
  const [open, setOpen] = useState(false)
  const names = sizes.join(' ')

  // An opened text shows all of its lines, so it is only fitted again once it is closed
  const fit = useCallback(() => {
    if (!open) fold(sectionRef.current, boxRef.current, wordsRef.current, names.split(' '))
  }, [sectionRef, boxRef, wordsRef, names, open])
  useScreenFit(sectionRef, fit, content)

  // Closing a long text from its end must not leave the visitor somewhere further down the page
  const wasOpen = useRef(false)
  useEffect(() => {
    if (wasOpen.current && !open && sectionRef.current.getBoundingClientRect().top < 0) {
      sectionRef.current.scrollIntoView({ behavior: 'instant' })
    }
    wasOpen.current = open
  }, [sectionRef, open])

  return [open, setOpen]
}
