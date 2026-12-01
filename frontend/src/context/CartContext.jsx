import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { cartApi } from '../api/cart'
import { useAuth } from '../hooks/useAuth'
import { CartContext } from './contexts'

/**
 * The customer's cart, always as the server prices it (CartResponse). Guests and staff have
 * no cart: "Add to cart" sends a guest to login and back to the page they were on (gap G36).
 */
export function CartProvider({ children }) {
  const { isCustomer, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [cart, setCart] = useState(null)
  const [loading, setLoading] = useState(false)

  const fetchCart = useCallback(async () => {
    if (!isCustomer) {
      return null
    }
    try {
      setLoading(true)
      const data = await cartApi.getCart()
      setCart(data)
      return data
    } catch {
      // Network error or expired session; the axios layer handles the session.
      return null
    } finally {
      setLoading(false)
    }
  }, [isCustomer])

  useEffect(() => {
    fetchCart()
  }, [fetchCart])

  const addItem = useCallback(
    async (menuItemId, quantity = 1, itemName = 'Dish') => {
      if (!isAuthenticated) {
        toast('Log in to add dishes to your cart', { icon: '🔒' })
        navigate('/login', { state: { from: location } })
        return false
      }
      if (!isCustomer) {
        toast.error('Staff accounts cannot order. Log in with a customer account.')
        return false
      }
      try {
        const updated = await cartApi.addItem(menuItemId, quantity)
        setCart(updated)
        toast.success(`Added ${itemName} to cart!`)
        return true
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to add item to cart')
        return false
      }
    },
    [isAuthenticated, isCustomer, navigate, location],
  )

  const updateQuantity = useCallback(async (menuItemId, quantity) => {
    try {
      const updated =
        quantity <= 0 ? await cartApi.removeItem(menuItemId) : await cartApi.updateQuantity(menuItemId, quantity)
      setCart(updated)
      return true
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update quantity')
      return false
    }
  }, [])

  const removeItem = useCallback(async (menuItemId) => {
    try {
      const updated = await cartApi.removeItem(menuItemId)
      setCart(updated)
      toast.success('Item removed from cart')
      return true
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove item')
      return false
    }
  }, [])

  const clearCart = useCallback(async () => {
    try {
      const updated = await cartApi.clearCart()
      setCart(updated)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to clear the cart')
    }
  }, [])

  const value = useMemo(
    () => ({
      // A cart left over from a previous customer is never shown to anyone else.
      cart: isCustomer ? cart : null,
      loading,
      itemCount: isCustomer ? cart?.itemCount || 0 : 0,
      fetchCart,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    }),
    [cart, isCustomer, loading, fetchCart, addItem, updateQuantity, removeItem, clearCart],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
