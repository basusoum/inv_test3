import { createContext, useContext, useState } from 'react'

const AlertContext = createContext(null)

export function AlertProvider({ children }) {
  const [sendMode, setSendMode] = useState('auto')
  const [dispatchedIds, setDispatchedIds] = useState(new Set())

  const dispatch = (ids) => {
    setDispatchedIds(prev => new Set([...prev, ...ids]))
  }

  return (
    <AlertContext.Provider value={{ sendMode, setSendMode, dispatchedIds, dispatch }}>
      {children}
    </AlertContext.Provider>
  )
}

export const useAlertContext = () => {
  const ctx = useContext(AlertContext)
  if (!ctx) throw new Error('useAlertContext must be used within AlertProvider')
  return ctx
}
