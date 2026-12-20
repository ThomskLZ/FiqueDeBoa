import type { FdbApi } from '../shared/types'

declare global {
  interface Window {
    fdb: FdbApi
  }
}

export {}
