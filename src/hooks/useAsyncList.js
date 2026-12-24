import { useCallback, useEffect, useState } from 'react'

/**
 * Loads a list once and keeps track of loading and failure.
 * @param {() => Promise<Array>} fetchItems - must keep the same identity between renders
 */
export function useAsyncList(fetchItems) {
  const [items, setItems] = useState([])
  const [status, setStatus] = useState('loading') // 'loading' | 'ready' | 'error'

  /** @param quiet - keep showing the list while it loads again, also when that fails */
  const load = useCallback(async ({ quiet = false } = {}) => {
    if (!quiet) setStatus('loading')
    try {
      setItems(await fetchItems())
      setStatus('ready')
    } catch (error) {
      console.error('Error loading list:', error)
      if (!quiet) setStatus('error')
    }
  }, [fetchItems])

  useEffect(() => {
    load()
  }, [load])

  return { items, setItems, status, reload: load }
}
