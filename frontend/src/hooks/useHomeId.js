import { useState } from 'react'

const KEY = 'familyTree.homeId'

export function useHomeId() {
  const [homeId, setHomeIdState] = useState(() => localStorage.getItem(KEY) || null)

  function setHomeId(id) {
    if (id) localStorage.setItem(KEY, id)
    else localStorage.removeItem(KEY)
    setHomeIdState(id || null)
  }

  return { homeId, setHomeId }
}
