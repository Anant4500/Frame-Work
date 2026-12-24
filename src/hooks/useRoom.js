import { useLayoutEffect, useState } from 'react'

/**
 * How many rows of a list fit in the height that its screen leaves for it, and how much of that height stays empty.
 * CSS can ask for a fixed number of rows instead with --rows, as phones do.
 */
export function useRoom(listRef, items, open) {
  const [room, setRoom] = useState({ rows: Infinity, spare: 0 })

  useLayoutEffect(() => {
    const list = listRef.current
    if (open) {
      list.style.minHeight = ''
      return
    }
    const measure = () => {
      const all = [...list.children]
      const fixed = parseInt(getComputedStyle(list).getPropertyValue('--rows'), 10)
      // There is always room for one row, even when that makes the section taller than the screen
      list.style.minHeight = fixed ? '' : `${Math.ceil(all[0].getBoundingClientRect().height)}px`
      const end = list.getBoundingClientRect().bottom + 1
      const rows = fixed || Math.max(1, all.filter((row) => row.getBoundingClientRect().bottom <= end).length)
      const spare = fixed ? 0 : Math.max(0, Math.floor(end - 1 - all[Math.min(rows, all.length) - 1].getBoundingClientRect().bottom))
      setRoom((prev) => (prev.rows === rows && prev.spare === spare ? prev : { rows, spare }))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(list)
    for (const row of list.children) observer.observe(row)
    return () => observer.disconnect()
  }, [listRef, items, open])

  return room
}
