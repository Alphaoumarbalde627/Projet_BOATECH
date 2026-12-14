import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { CartContext, type CartLine } from './CartContext'
import type { StorefrontProduct } from '../services/storefrontProductService'

const STORAGE_KEY = 'boa-storefront-cart'

function isStoredCartLine(line: unknown): line is CartLine {
  if (typeof line !== 'object' || line === null || !('quantity' in line) || !('product' in line)) {
    return false
  }

  const product = line.product
  return typeof line.quantity === 'number'
    && Number.isInteger(line.quantity)
    && line.quantity > 0
    && line.quantity <= 100
    && typeof product === 'object'
    && product !== null
    && 'id' in product
    && typeof product.id === 'number'
    && Number.isInteger(product.id)
    && 'name' in product
    && typeof product.name === 'string'
    && 'category' in product
    && typeof product.category === 'string'
    && 'description' in product
    && (typeof product.description === 'string' || null === product.description)
    && 'price' in product
    && typeof product.price === 'number'
    && Number.isInteger(product.price)
    && product.price >= 0
    && 'stockQuantity' in product
    && typeof product.stockQuantity === 'number'
    && Number.isInteger(product.stockQuantity)
    && product.stockQuantity >= 0
    && 'image' in product
    && (typeof product.image === 'string' || null === product.image)
}

function readCart(): CartLine[] {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (!stored) return []

    const parsed: unknown = JSON.parse(stored)
    if (!Array.isArray(parsed)) throw new Error('Stored cart is not a list')

    return parsed.filter(isStoredCartLine)
  } catch (error) {
    console.error('Impossible de restaurer le panier enregistré.', error)
    return []
  }
}

function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartLine[]>(readCart)

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    } catch (error) {
      console.error('Impossible d’enregistrer le panier.', error)
    }
  }, [items])

  const updateProduct = useCallback((product: StorefrontProduct) => {
    setItems((current) => current.map((line) => line.product.id === product.id
      ? { ...line, product }
      : line))
  }, [])

  function addItem(product: StorefrontProduct) {
    setItems((current) => {
      const existing = current.find((line) => line.product.id === product.id)
      if (existing) {
        return current.map((line) => line.product.id === product.id
          ? { product, quantity: Math.min(line.quantity + 1, product.stockQuantity) }
          : line)
      }

      return [...current, { product, quantity: 1 }]
    })
  }

  function setQuantity(productId: number, quantity: number) {
    setItems((current) => current.flatMap((line) => {
      if (line.product.id !== productId) return [line]
      if (quantity < 1) return []

      return [{ ...line, quantity: Math.min(quantity, line.product.stockQuantity) }]
    }))
  }

  function removeItem(productId: number) {
    setItems((current) => current.filter((line) => line.product.id !== productId))
  }

  const value = {
    items,
    itemCount: items.reduce((total, item) => total + item.quantity, 0),
    addItem,
    updateProduct,
    setQuantity,
    removeItem,
    clearCart: () => setItems([]),
  }

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export default CartProvider
