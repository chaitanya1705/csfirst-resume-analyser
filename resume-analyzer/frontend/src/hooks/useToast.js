import { useState, useCallback } from 'react'

let _nextId = 0

export function useToast() {
  const [toasts, setToasts] = useState([])

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const toast = useCallback(
    (message, type = 'success', duration = 4500) => {
      const id = ++_nextId
      setToasts((prev) => [...prev, { id, message, type }])
      setTimeout(() => dismiss(id), duration)
      return id
    },
    [dismiss]
  )

  return { toasts, toast, dismiss }
}
