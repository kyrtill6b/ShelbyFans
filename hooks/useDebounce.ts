import { useState, useEffect } from 'react'

/**
 * Returns a debounced version of the provided value.
 * Updates only after the specified delay has passed without value changes.
 */
export function useDebounce<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState<T>(value)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs)
    return () => clearTimeout(timer)
  }, [value, delayMs])

  return debounced
}
