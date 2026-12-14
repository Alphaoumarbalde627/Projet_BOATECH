import { createContext } from 'react'
import type { StorefrontProduct } from '../services/storefrontProductService'

export interface CartLine {
  product: StorefrontProduct
  quantity: number
}

export interface CartContextValue {
  items: CartLine[]
  itemCount: number
  addItem: (product: StorefrontProduct) => void
  updateProduct: (product: StorefrontProduct) => void
  setQuantity: (productId: number, quantity: number) => void
  removeItem: (productId: number) => void
  clearCart: () => void
}

export const CartContext = createContext<CartContextValue | null>(null)
