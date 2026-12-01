import { useContext } from 'react'
import { CartContext } from '../context/contexts'

/** `{ cart, loading, itemCount, fetchCart, addItem, updateQuantity, removeItem, clearCart }`. */
export function useCart() {
  const context = useContext(CartContext)
  if (!context) {
    throw new Error('useCart must be used within a CartProvider')
  }
  return context
}
