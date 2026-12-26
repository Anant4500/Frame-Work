import { useLayoutEffect, useState } from 'react'

const NARROWEST = 150

/**
 * How many posters stand side by side: just enough for one row with its words to fit the height that is left for it
 * @param width - of the row
 * @param gap - between two posters
 * @param height - left for a poster, without the words below it
 * @param widest - no poster is wider than this
 * @param total - all the films there are
 */
export function columnsFor({ width, gap, height, widest, total }) {
  const posterWidth = (count) => (width + gap) / count - gap
  let count = 2
  while (posterWidth(count + 1) >= NARROWEST && (posterWidth(count) > widest || posterWidth(count) * 1.5 > height)) count += 1
  // Otherwise the last film would be all that there is in the second row
  return total === count + 1 && posterWidth(total) >= NARROWEST ? total : count
}

/**
 * Sets --c on the page, which the CSS uses: how many films stand side by side on the first screen. Phones have one.
 * @param pageRef - around the list; its min-height is one screen
 * @param total - all the films there are, also while a filter hides some: filtering must not change the size of the posters
 * @param shown - says which list is on the page, if any; measured again when it changes
 */
export function useColumns(pageRef, total, shown) {
  const [columns, setColumns] = useState(5)

  useLayoutEffect(() => {
    const page = pageRef.current
    const measure = () => {
      const list = page.querySelector('.explore-list')
      if (!list) return
      if (window.matchMedia('(max-width: 640px)').matches) {
        setColumns(1)
        return
      }
      const style = getComputedStyle(list)
      const [top, right, left, gap] = [style.paddingTop, style.paddingRight, style.paddingLeft, style.columnGap].map(parseFloat)
      const letters = parseFloat(getComputedStyle(list.querySelector('.explore-film')).fontSize)
      const words = 17 + letters * 4.4 // a name in two lines and one line below it, whatever the films are called
      const count = columnsFor({
        width: list.clientWidth - left - right,
        gap,
        height: parseFloat(getComputedStyle(page).minHeight) - list.offsetTop - top - words,
        widest: Math.max(230, window.innerWidth * .17),
        total,
      })
      page.style.setProperty('--c', String(count))
      setColumns(count)
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [pageRef, total, shown])

  return columns
}
