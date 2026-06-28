const STORAGE_KEY = 'astronomy-sims-progress'

export function getCompletedSims(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return new Set()
    return new Set(JSON.parse(raw) as string[])
  } catch {
    return new Set()
  }
}

export function markSimComplete(id: string): void {
  const set = getCompletedSims()
  set.add(id)
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...set]))
}

export function isSimComplete(id: string): boolean {
  return getCompletedSims().has(id)
}

export function getUnitProgress(_unitId: string, simIds: string[]): { done: number; total: number } {
  const completed = getCompletedSims()
  const done = simIds.filter((id) => completed.has(id)).length
  return { done, total: simIds.length }
}

export function toggleSimComplete(id: string): boolean {
  const set = getCompletedSims()
  if (set.has(id)) {
    set.delete(id)
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...set]))
    return false
  }
  set.add(id)
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...set]))
  return true
}
