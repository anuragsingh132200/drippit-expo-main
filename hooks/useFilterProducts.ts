import { useCallback, useMemo } from "react"
import { ProductRow } from "@/constants/Types"
import { useBrands } from "./useBrands"

// Update FilterOptions to match your existing state structure
type FilterOptions = {
  selectedBrands: string[]    // Changed from brand
  selectedProducts: string[]  // Changed from productType
  selectedColors: string[]    // Changed from color
  priceRange: { min: number; max: number }
  isOnSale: boolean          // Changed from onSale
}

export default function useProductFilter(products: ProductRow[], filters: FilterOptions): ProductRow[] {
  const { brands } = useBrands();

  // console.log('Filter Debug:', {
  //   totalProducts: products?.length || 0,
  //   activeFilters: filters,
  //   availableBrands: brands?.length || 0,
  //   selectedBrands: filters.selectedBrands // Updated to match new structure
  // });

  if (!products || products.length === 0) return []

  return products.filter((product) => {
    // Filter by brand IDs (updated property names)
    if (filters.selectedBrands.length > 0) {
      const filterids = brands
        .filter((brand) => filters.selectedBrands.includes(brand.name))
        .map((brand) => brand.id)
      const hasMatchingBrand = filterids.includes(product.vendor_id)
      if (!hasMatchingBrand) return false
    }

    // Filter by product type (updated property names)
    if (filters.selectedProducts.length > 0) {
      const productTags = product.meta?.tags || []
      const hasMatchingType = filters.selectedProducts.some((type) => {
        const description = product.description?.toLowerCase() || ''
        const label = product.label?.toLowerCase() || ''
        return productTags.includes(type) || 
               productTags.some((tag) => tag?.toLowerCase().includes(type.toLowerCase())) ||
               description.includes(type.toLowerCase()) ||
               label.includes(type.toLowerCase())
      })
      if (!hasMatchingType) return false
    }

    // Filter by color (updated property names)
    if (filters.selectedColors.length > 0) {
      const productColors = product.meta?.colors || []
      const hasMatchingColor = filters.selectedColors.some(color =>
        productColors.some(pc => pc.toLowerCase().includes(color.toLowerCase()))
      )
      if (!hasMatchingColor) return false
    }

    // Filter by price range (stays the same)
    if (filters.priceRange.min > 0 || filters.priceRange.max < 10000) {
      const price = Number(product.price.default)
      if (price < filters.priceRange.min || price > filters.priceRange.max) return false
    }

    // Filter by sale status (updated property name)
    if (filters.isOnSale) {
      const isOnSale = (product.price.meta as any)?.IS_ON_SALE === true
      if (!isOnSale) return false
    }

    return true
  })
}