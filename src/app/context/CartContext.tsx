import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import axios from "axios";
import { useTranslation } from "react-i18next";
import { useGlobals } from "../hooks/useGlobals";
import { serverApi } from "../../lib/config";
import useBasket from "../hooks/useBasket";
import { CartItem } from "../../lib/types/search";
import { Product } from "../../lib/types/product";
import { effectivePrice } from "../../lib/format";

type Basket = ReturnType<typeof useBasket>;

interface CartValue extends Basket {
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  isInCart: (productId: string) => boolean;
  /** Adds copies of a product (default one), charging its sale price when it has one */
  addProduct: (product: Product, quantity?: number) => void;
}

const CartContext = createContext<CartValue | undefined>(undefined);

export const toCartItem = (product: Product): CartItem => ({
  _id: product._id,
  quantity: 1,
  name: product.productName,
  price: effectivePrice(product),
  image: product.productImages?.[0] ?? "",
});

const SYNC_DELAY_MS = 1500;

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const basket = useBasket();
  const [isOpen, setOpen] = useState(false);
  const { authMember } = useGlobals();
  const { i18n } = useTranslation();
  const lastSent = useRef("");

  // A signed-in reader's cart is mirrored to the server (debounced), so the shop
  // can send one "books are waiting in your cart" reminder later. Best effort.
  useEffect(() => {
    if (!authMember) {
      lastSent.current = "";
      return;
    }
    const items = basket.cartItems.map((item) => ({ productId: item._id, quantity: item.quantity }));
    const body = JSON.stringify(items);
    if (body === lastSent.current) return;
    const timer = window.setTimeout(() => {
      axios
        .put(`${serverApi}/member/cart`, { items, lang: i18n.language }, { withCredentials: true })
        .then(() => (lastSent.current = body))
        .catch(() => undefined);
    }, SYNC_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [authMember, basket.cartItems, i18n.language]);

  const value: CartValue = {
    ...basket,
    isOpen,
    openCart: () => setOpen(true),
    closeCart: () => setOpen(false),
    isInCart: (productId) => basket.cartItems.some((item) => item._id === productId),
    addProduct: (product, quantity = 1) => basket.addMany(toCartItem(product), quantity),
  };
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used inside CartProvider");
  return context;
};
