import React, { createContext, useContext, useState, ReactNode } from "react";
import { ProductRow } from "@/constants/Types";
import { useSession } from "@/context/ctx";

interface CartContextType {
  cart: ProductRow[];
  products: ProductRow[];
  setProducts: (products: ProductRow[]) => void;
  addToCart: (item: ProductRow) => void;
  removeFromCart: (itemId: string) => void;
  filters: {
    selectedBrands: string[];
    selectedProducts: string[];
    selectedColors: string[];
    priceRange: { min: number; max: number };
    isOnSale: boolean;
  };
  searchText: string;
  setSearchText: (text: string) => void;
  setFilters: (filters: Partial<CartContextType["filters"]>) => void;
  searchResults: ProductRow[];
  setSearchResults: (results: ProductRow[]) => void;
  performSearch: (text: string, results?: ProductRow[]) => void;
  hasSearched: boolean;
  quantities: { [key: string]: number };
  updateItemQuantity: (itemId: string, delta: number) => void;
  selectedSizes: { [key: string]: string };
  updateSelectedItemSize: (itemId: string, size: string) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [cart, setCart] = useState<ProductRow[]>([]);
  const [filters, setFiltersState] = useState<CartContextType["filters"]>({
    selectedBrands: [],
    selectedProducts: [],
    selectedColors: [],
    priceRange: { min: 0, max: 10000 },
    isOnSale: false,
  });
  const [searchText, setSearchText] = useState<string>("");
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [searchResults, setSearchResults] = useState<ProductRow[]>([]);
  const [hasSearched, setHasSearched] = useState<boolean>(false);
  const [quantities, setQuantities] = useState<{ [key: string]: number }>({});
  const [selectedSizes, setSelectedSizes] = useState<{ [key: string]: string }>(
    {}
  );
  const { isGuest } = useSession();

  // Clear cart when guest mode is disabled
  React.useEffect(() => {
    if (!isGuest) {
      setCart([]);
      setQuantities({});
      setSelectedSizes({});
    }
  }, [isGuest]);

  // Add effect to sync quantities with cart
  React.useEffect(() => {
    // When cart changes, ensure quantities exist for all items
    const newQuantities = { ...quantities };
    cart.forEach((item) => {
      if (!newQuantities[item.id]) {
        newQuantities[item.id] = 1;
      }
    });
    // Remove quantities for items no longer in cart
    Object.keys(newQuantities).forEach((itemId) => {
      if (!cart.find((item) => item.id === itemId)) {
        delete newQuantities[itemId];
      }
    });
    setQuantities(newQuantities);
  }, [cart]);

  // Add effect to sync selected sizes with cart
  React.useEffect(() => {
    // Remove sizes for items no longer in cart
    const newSelectedSizes = { ...selectedSizes };
    Object.keys(newSelectedSizes).forEach((itemId) => {
      if (!cart.find((item) => item.id === itemId)) {
        delete newSelectedSizes[itemId];
      }
    });
    setSelectedSizes(newSelectedSizes);
  }, [cart]);

  const addToCart = (item: ProductRow) => {
    setCart((prevCart) => {
      const itemExists = prevCart.find((cartItem) => cartItem.id === item.id);
      if (!itemExists) {
        // Item is not in cart, add it and set quantity to 1
        setQuantities((prevQuantities) => ({
          ...prevQuantities,
          [item.id]: 1,
        }));
        return [...prevCart, item];
      } else {
        // Item is already in cart, increase quantity
        updateItemQuantity(item.id, 1);
        return prevCart;
      }
    });
  };

  const removeFromCart = (itemId: string) => {
    setCart((prevCart) => prevCart.filter((item) => item.id !== itemId));
    setQuantities((prevQuantities) => {
      const newQuantities = { ...prevQuantities };
      delete newQuantities[itemId];
      return newQuantities;
    });
  };

  const updateItemQuantity = (itemId: string, delta: number) => {
    setQuantities((prevQuantities) => {
      const currentQuantity = prevQuantities[itemId] || 0;
      const newQuantity = Math.max(1, currentQuantity + delta);
      return { ...prevQuantities, [itemId]: newQuantity };
    });
  };

  const updateSelectedItemSize = (itemId: string, size: string) => {
    setSelectedSizes((prevSizes) => ({ ...prevSizes, [itemId]: size }));
  };

  const setFilters = (newFilters: Partial<CartContextType["filters"]>) => {
    setFiltersState((prevFilters) => ({ ...prevFilters, ...newFilters }));
  };

  // New function to handle both search text and results in one operation
  const performSearch = (text: string, results?: ProductRow[]) => {
    setSearchText(text);
    if (results) {
      setSearchResults(results);
      setHasSearched(true);
    }
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        filters,
        setFilters,
        searchText,
        setSearchText,
        products,
        setProducts,
        searchResults,
        setSearchResults,
        performSearch,
        hasSearched,
        quantities,
        updateItemQuantity,
        selectedSizes,
        updateSelectedItemSize,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
};
