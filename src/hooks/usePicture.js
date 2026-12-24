import { useEffect, useState } from 'react'

/** The address of a chosen picture, to show it before it is uploaded. Null without a file. */
export function usePicture(file) {
  const [url, setUrl] = useState(null)
  useEffect(() => {
    if (!file) return
    const address = URL.createObjectURL(file)
    setUrl(address)
    return () => {
      URL.revokeObjectURL(address)
      setUrl(null)
    }
  }, [file])
  return url
}
