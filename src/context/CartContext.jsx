// src/context/CartContext.jsx
//
// Cart rules:
//  - Anyone can add to the cart. A guest's cart lives in localStorage on this device.
//  - A logged-in user's cart lives in the `cart_items` table (per user, RLS-protected).
//  - When a guest logs in, their device cart is merged into their account cart, then cleared.
//  - On logout the in-memory cart and saved address are cleared (the account cart stays in the DB).
//  - Prices here are for display only; the server recomputes order totals from `products`.

import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from "react";
import { supabase } from "../lib/supabase";

const CartContext = createContext(null);

const GUEST_KEY = "smac_guest_cart_v1";
const MAX_QTY = 20;

// Only keep what the cart UI needs; never trust these for pricing on the server.
const snapshot = (p) => ({
  id: p.id,
  name: p.name, name_hi: p.name_hi,
  headline: p.headline, headline_hi: p.headline_hi,
  price: p.price,
  image: p.image, image_url: p.image_url, img: p.img,
});

const readGuestCart = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(GUEST_KEY) || "[]");
    return Array.isArray(raw)
      ? raw.filter(i => i && i.id != null && Number.isFinite(i.qty) && i.qty > 0)
           .map(i => ({ ...i, qty: Math.min(Math.floor(i.qty), MAX_QTY) }))
      : [];
  } catch {
    return [];
  }
};
const writeGuestCart = (items) => {
  try { localStorage.setItem(GUEST_KEY, JSON.stringify(items)); } catch { /* storage full or blocked */ }
};
const clearGuestCart = () => {
  try { localStorage.removeItem(GUEST_KEY); } catch { /* ignore */ }
};

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState(readGuestCart);
  const [userId, setUserId] = useState(null);
  const [deliveryAddress, setDeliveryAddress] = useState(null);
  const [addressLoaded, setAddressLoaded] = useState(false);

  // Always-current copies for async handlers (avoids side effects inside setState updaters)
  const cartRef = useRef(cart);
  const userIdRef = useRef(userId);
  useEffect(() => { cartRef.current = cart; }, [cart]);
  useEffect(() => { userIdRef.current = userId; }, [userId]);

  // Guests: persist the cart on this device
  useEffect(() => {
    if (!userId) writeGuestCart(cart.map(i => ({ ...snapshot(i), qty: i.qty })));
  }, [cart, userId]);

  // Track auth state
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUserId(session?.user?.id ?? null);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setUserId(session?.user?.id ?? null);
      if (event === "SIGNED_OUT") {
        setCart([]);
        clearGuestCart();
        setDeliveryAddress(null);
        setAddressLoaded(false);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const loadCartFromDB = useCallback(async (uid) => {
    const { data, error } = await supabase
      .from("cart_items")
      .select("qty, products(*)")
      .eq("user_id", uid);
    if (error) { console.error("Load cart error:", error.message); return null; }
    return (data || [])
      .filter(row => row.products)
      .map(row => ({ ...row.products, qty: row.qty }));
  }, []);

  const loadAddressFromDB = useCallback(async (uid) => {
    const { data, error } = await supabase
      .from("profiles")
      .select("delivery_address")
      .eq("id", uid)
      .maybeSingle();
    if (error) console.error("Load address error:", error.message);
    setDeliveryAddress(data?.delivery_address || null);
    setAddressLoaded(true);
  }, []);

  // On login: merge the device (guest) cart into the account cart
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    (async () => {
      const guest = readGuestCart();
      const dbCart = (await loadCartFromDB(userId)) || [];
      if (cancelled) return;

      if (guest.length > 0) {
        const merged = [...dbCart];
        for (const g of guest) {
          const existing = merged.find(i => i.id === g.id);
          if (existing) existing.qty = Math.min(existing.qty + g.qty, MAX_QTY);
          else merged.push({ ...g });
        }
        const rows = merged.map(i => ({ user_id: userId, product_id: i.id, qty: i.qty }));
        const { error } = await supabase.from("cart_items").upsert(rows, { onConflict: "user_id,product_id" });
        if (error) console.error("Cart merge error:", error.message);
        else clearGuestCart();
        if (!cancelled) setCart(merged);
      } else {
        setCart(dbCart);
      }
      loadAddressFromDB(userId);
    })();
    return () => { cancelled = true; };
  }, [userId, loadCartFromDB, loadAddressFromDB]);

  const saveAddress = async (address) => {
    setDeliveryAddress(address);
    const uid = userIdRef.current;
    if (!uid) return;
    const { error } = await supabase
      .from("profiles")
      .upsert({ id: uid, delivery_address: address }, { onConflict: "id" });
    if (error) console.error("Address save error:", error.message);
  };

  const syncItem = (productId, qty) => {
    const uid = userIdRef.current;
    if (!uid) return; // guests: the effect above writes localStorage
    const req = qty < 1
      ? supabase.from("cart_items").delete().eq("user_id", uid).eq("product_id", productId)
      : supabase.from("cart_items").upsert(
          { user_id: uid, product_id: productId, qty },
          { onConflict: "user_id,product_id" }
        );
    req.then(({ error }) => { if (error) console.error("Cart sync error:", error.message); });
  };

  const addToCart = (product) => {
    const existing = cartRef.current.find(i => i.id === product.id);
    const qty = Math.min((existing?.qty || 0) + 1, MAX_QTY);
    setCart(prev => existing
      ? prev.map(i => (i.id === product.id ? { ...i, qty } : i))
      : [...prev, { ...product, qty }]);
    syncItem(product.id, qty);
  };

  const removeFromCart = (id) => {
    setCart(prev => prev.filter(i => i.id !== id));
    syncItem(id, 0);
  };

  const updateQty = (id, qty) => {
    if (qty < 1) { removeFromCart(id); return; }
    const capped = Math.min(qty, MAX_QTY);
    setCart(prev => prev.map(i => (i.id === id ? { ...i, qty: capped } : i)));
    syncItem(id, capped);
  };

  const clearCart = async () => {
    setCart([]);
    clearGuestCart();
    const uid = userIdRef.current;
    if (uid) await supabase.from("cart_items").delete().eq("user_id", uid);
  };

  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);
  const cartTotal = cart.reduce((sum, item) => sum + item.qty * (item.price || 0), 0);

  return (
    <CartContext.Provider value={{
      cart, addToCart, removeFromCart, updateQty, clearCart,
      cartCount, cartTotal,
      deliveryAddress, saveAddress, addressLoaded,
    }}>
      {children}
    </CartContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
};
