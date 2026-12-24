import { useEffect, useRef } from 'react'

/** Whether the visitor is still on this part of the page: a ref, to look at after something that takes a while */
export function useIsHere() {
  const isHere = useRef(true)
  useEffect(() => {
    isHere.current = true
    return () => {
      isHere.current = false
    }
  }, [])
  return isHere
}
