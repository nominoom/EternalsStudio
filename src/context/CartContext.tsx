'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useUser } from '@clerk/nextjs';
import { DiscountCode, Product, getProductPricing } from '../lib/catalog';

interface CartContextType {
  cart: Product[];
  isCartOpen: boolean;
  checkoutLoading: boolean;
  appliedDiscount: DiscountCode | null;
  setAppliedDiscount: (discount: DiscountCode | null) => void;
  addToCart: (product: Product) => void;
  removeFromCart: (id: string) => void;
  clearCart: () => void;
  toggleCart: () => void;
  setIsCartOpen: (isOpen: boolean) => void;
  handleCheckout: (options?: {
    scopeType?: string;
    organizationName?: string;
    discountCode?: string;
  }) => Promise<void>;
  cartSubtotal: number;
  discountAmount: number;
  cartTotal: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { isSignedIn } = useUser();
  const [cart, setCart] = useState<Product[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [appliedDiscount, setAppliedDiscount] = useState<DiscountCode | null>(null);

  useEffect(() => {
    const savedCart = localStorage.getItem('eternalsCart');
    if (savedCart) {
      try {
        setCart(JSON.parse(savedCart));
      } catch (e) {
        console.error('Failed to load cart from localStorage:', e);
      }
    }
  }, []);

  const saveCart = (newCart: Product[]) => {
    setCart(newCart);
    if (typeof window !== 'undefined') {
      localStorage.setItem('eternalsCart', JSON.stringify(newCart));
    }
  };

  const addToCart = (product: Product) => {
    if (cart.some((item) => item.id === product.id)) {
      setIsCartOpen(true);
      return;
    }
    const newCart = [...cart, product];
    saveCart(newCart);
    setIsCartOpen(true);
  };

  const removeFromCart = (id: string) => {
    const newCart = cart.filter((item) => item.id !== id);
    saveCart(newCart);
  };

  const clearCart = () => {
    saveCart([]);
    setAppliedDiscount(null);
  };

  const toggleCart = () => {
    setIsCartOpen((prev) => !prev);
  };

  const cartSubtotal = cart.reduce((sum, item) => {
    const { effectivePrice } = getProductPricing(item);
    return sum + effectivePrice;
  }, 0);

  let discountAmount = 0;
  if (appliedDiscount && appliedDiscount.active && cartSubtotal >= (appliedDiscount.min_order_amount || 0)) {
    const eligibleSubtotal = cart.reduce((sum, item) => {
      const matchesCat =
        !appliedDiscount.applies_to_category ||
        appliedDiscount.applies_to_category === 'all' ||
        appliedDiscount.applies_to_category === item.category;
      if (!matchesCat) return sum;
      return sum + getProductPricing(item).effectivePrice;
    }, 0);

    if (appliedDiscount.type === 'percentage') {
      discountAmount = Number(((eligibleSubtotal * appliedDiscount.value) / 100).toFixed(2));
    } else {
      discountAmount = Math.min(eligibleSubtotal, appliedDiscount.value);
    }
  }

  const cartTotal = Math.max(0, Number((cartSubtotal - discountAmount).toFixed(2)));

  const handleCheckout = async (options?: {
    scopeType?: string;
    organizationName?: string;
    discountCode?: string;
  }) => {
    if (!isSignedIn) {
      window.location.href = `/sign-in?redirect_url=${encodeURIComponent(window.location.href)}`;
      return;
    }

    if (cart.length === 0) return;

    setCheckoutLoading(true);
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: cart,
          scopeType: options?.scopeType || 'personal',
          organizationName: options?.organizationName || '',
          discountCode: options?.discountCode || appliedDiscount?.code || '',
        }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        throw new Error(data.error || 'Failed to initiate checkout');
      }
    } catch (err: any) {
      alert(err.message || 'Checkout failed');
    } finally {
      setCheckoutLoading(false);
    }
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        isCartOpen,
        checkoutLoading,
        appliedDiscount,
        setAppliedDiscount,
        addToCart,
        removeFromCart,
        clearCart,
        toggleCart,
        setIsCartOpen,
        handleCheckout,
        cartSubtotal,
        discountAmount,
        cartTotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
