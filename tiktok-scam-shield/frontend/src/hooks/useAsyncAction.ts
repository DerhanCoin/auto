import { useState, useCallback } from 'react'
import api from '../services/api'

export function useAsyncAction<T = any>() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<T | null>(null)

  const execute = useCallback(async (
    asyncFn: () => Promise<T>,
    onSuccess?: (result: T) => void,
  ) => {
    try {
      setLoading(true)
      setError(null)
      const result = await asyncFn()
      setData(result)
      onSuccess?.(result)
      return result
    } catch (err: any) {
      const message = err.response?.data?.detail || err.message || 'An error occurred'
      setError(message)
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  const reset = useCallback(() => {
    setLoading(false)
    setError(null)
    setData(null)
  }, [])

  return { loading, error, data, execute, reset }
}
