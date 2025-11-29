import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import axios from 'axios'
import { Endpoints } from '@/constants/Endpoints'
import type { VendorRow } from '../app/(app)/onboarding/brands'

interface BrandsContextType {
  brands: VendorRow[]
  loading: boolean
  error: Error | null
}

const BrandsContext = createContext<BrandsContextType | undefined>(undefined)

export function BrandsProvider({ children }: { children: ReactNode }): JSX.Element {
  const [brands, setBrands] = useState<VendorRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchBrands = async () => {
    try {
      setLoading(true)
      setError(null)
      const res = await axios.get(Endpoints.VENDORS_RETRIEVE_VENDOR)
      setBrands(res.data)
      // console.log('Fetched brands:', res.data)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch brands'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchBrands()
  }, [])

  return (
    <BrandsContext.Provider value={{ brands, loading, error}}>
      {children}
    </BrandsContext.Provider>
  )
}

export function useBrands() {
  const context = useContext(BrandsContext)
  if (context === undefined) {
    throw new Error('useBrands must be used within a BrandsProvider')
  }
  return context
}