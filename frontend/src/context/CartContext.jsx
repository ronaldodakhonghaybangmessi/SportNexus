import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiRequest } from '../api/client';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState({ items: [], subtotal: 0, total_items: 0 });
  const [loading, setLoading] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!user) {
      setCart({ items: [], subtotal: 0, total_items: 0 });
      return;
    }
    setLoading(true);
    try {
      const data = await apiRequest('/cart');
      setCart(data);
    } catch {
      // ignore if token expired
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addToCart = async (payload) => {
    const data = await apiRequest('/cart/items', { method: 'POST', body: payload });
    setCart(data);
    return data;
  };

  const updateItemQty = async (itemId, quantity) => {
    const data = await apiRequest(`/cart/items/${itemId}`, { method: 'PUT', body: { quantity } });
    setCart(data);
    return data;
  };

  const removeItem = async (itemId) => {
    const data = await apiRequest(`/cart/items/${itemId}`, { method: 'DELETE' });
    setCart(data);
    return data;
  };

  const clearCart = async () => {
    const data = await apiRequest('/cart', { method: 'DELETE' });
    setCart(data);
    return data;
  };

  return (
    <CartContext.Provider value={{ cart, loading, refreshCart, addToCart, updateItemQty, removeItem, clearCart }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
