import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Auth Store
export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      setAuth: (user, token) => {
        set({ user, token, isAuthenticated: !!token, error: null });
      },

      login: async (email, password) => {
        set({ isLoading: true, error: null });
        try {
          const response = await axios.post(`${API}/auth/login`, { email, password });
          const { access_token, user } = response.data;
          set({ user, token: access_token, isAuthenticated: true, isLoading: false });
          return { success: true };
        } catch (error) {
          const message = error.response?.data?.detail || 'Login failed';
          set({ error: message, isLoading: false });
          return { success: false, error: message };
        }
      },

      register: async (name, email, password, phone) => {
        set({ isLoading: true, error: null });
        try {
          const response = await axios.post(`${API}/auth/register`, { name, email, password, phone });
          const { access_token, user } = response.data;
          set({ user, token: access_token, isAuthenticated: true, isLoading: false });
          return { success: true };
        } catch (error) {
          const message = error.response?.data?.detail || 'Registration failed';
          set({ error: message, isLoading: false });
          return { success: false, error: message };
        }
      },

      logout: () => {
        set({ user: null, token: null, isAuthenticated: false, error: null });
        useCartStore.getState().clearLocalCart();
        useWishlistStore.getState().clearWishlist();
      },

      getAuthHeader: () => {
        const token = get().token;
        return token ? { Authorization: `Bearer ${token}` } : {};
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({ user: state.user, token: state.token, isAuthenticated: state.isAuthenticated }),
    }
  )
);

// Cart Store
export const useCartStore = create(
  persist(
    (set, get) => ({
      items: [],
      isLoading: false,

      fetchCart: async () => {
        const token = useAuthStore.getState().token;
        if (!token) return;
        
        set({ isLoading: true });
        try {
          const response = await axios.get(`${API}/cart`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          set({ items: response.data.items, isLoading: false });
        } catch (error) {
          set({ isLoading: false });
        }
      },

      addToCart: async (product, quantity, size, color, customization = null) => {
        const token = useAuthStore.getState().token;
        if (!token) {
          // Store in local state for guest users
          const items = get().items;
          const existingIdx = items.findIndex(
            (item) => item.product_id === product.id && item.size === size && item.color === color
          );
          
          if (existingIdx !== -1) {
            items[existingIdx].quantity += quantity;
            set({ items: [...items] });
          } else {
            set({
              items: [
                ...items,
                {
                  id: `local-${Date.now()}`,
                  product_id: product.id,
                  product,
                  quantity,
                  size,
                  color,
                  customization,
                },
              ],
            });
          }
          return { success: true };
        }

        try {
          await axios.post(
            `${API}/cart/add`,
            { product_id: product.id, quantity, size, color, customization },
            { headers: { Authorization: `Bearer ${token}` } }
          );
          await get().fetchCart();
          return { success: true };
        } catch (error) {
          return { success: false, error: error.response?.data?.detail };
        }
      },

      updateQuantity: async (itemId, quantity) => {
        const token = useAuthStore.getState().token;
        if (!token) {
          const items = get().items.map((item) =>
            item.id === itemId ? { ...item, quantity } : item
          ).filter((item) => item.quantity > 0);
          set({ items });
          return;
        }

        try {
          await axios.put(
            `${API}/cart/update/${itemId}?quantity=${quantity}`,
            {},
            { headers: { Authorization: `Bearer ${token}` } }
          );
          await get().fetchCart();
        } catch (error) {
          console.error('Failed to update cart:', error);
        }
      },

      removeFromCart: async (itemId) => {
        const token = useAuthStore.getState().token;
        if (!token) {
          set({ items: get().items.filter((item) => item.id !== itemId) });
          return;
        }

        try {
          await axios.delete(`${API}/cart/remove/${itemId}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          await get().fetchCart();
        } catch (error) {
          console.error('Failed to remove from cart:', error);
        }
      },

      clearCart: async () => {
        const token = useAuthStore.getState().token;
        if (!token) {
          set({ items: [] });
          return;
        }

        try {
          await axios.delete(`${API}/cart/clear`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          set({ items: [] });
        } catch (error) {
          console.error('Failed to clear cart:', error);
        }
      },

      clearLocalCart: () => set({ items: [] }),

      getCartTotal: () => {
        const items = get().items;
        return items.reduce((total, item) => {
          const price = item.product?.price || 0;
          return total + price * item.quantity;
        }, 0);
      },

      getCartCount: () => {
        return get().items.reduce((count, item) => count + item.quantity, 0);
      },
    }),
    {
      name: 'cart-storage',
      partialize: (state) => ({ items: state.items }),
    }
  )
);

// Wishlist Store
export const useWishlistStore = create(
  persist(
    (set, get) => ({
      items: [],
      isLoading: false,

      fetchWishlist: async () => {
        const token = useAuthStore.getState().token;
        if (!token) return;

        set({ isLoading: true });
        try {
          const response = await axios.get(`${API}/wishlist`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          set({ items: response.data.items, isLoading: false });
        } catch (error) {
          set({ isLoading: false });
        }
      },

      addToWishlist: async (product) => {
        const token = useAuthStore.getState().token;
        if (!token) {
          const items = get().items;
          if (!items.find((item) => item.id === product.id)) {
            set({ items: [...items, product] });
          }
          return { success: true };
        }

        try {
          await axios.post(
            `${API}/wishlist/add/${product.id}`,
            {},
            { headers: { Authorization: `Bearer ${token}` } }
          );
          await get().fetchWishlist();
          return { success: true };
        } catch (error) {
          return { success: false, error: error.response?.data?.detail };
        }
      },

      removeFromWishlist: async (productId) => {
        const token = useAuthStore.getState().token;
        if (!token) {
          set({ items: get().items.filter((item) => item.id !== productId) });
          return;
        }

        try {
          await axios.delete(`${API}/wishlist/remove/${productId}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          await get().fetchWishlist();
        } catch (error) {
          console.error('Failed to remove from wishlist:', error);
        }
      },

      isInWishlist: (productId) => {
        return get().items.some((item) => item.id === productId);
      },

      clearWishlist: () => set({ items: [] }),
    }),
    {
      name: 'wishlist-storage',
      partialize: (state) => ({ items: state.items }),
    }
  )
);

// UI Store
export const useUIStore = create((set) => ({
  isCartOpen: false,
  isSearchOpen: false,
  isMobileMenuOpen: false,
  isAnnouncementVisible: true,

  toggleCart: () => set((state) => ({ isCartOpen: !state.isCartOpen })),
  openCart: () => set({ isCartOpen: true }),
  closeCart: () => set({ isCartOpen: false }),
  
  toggleSearch: () => set((state) => ({ isSearchOpen: !state.isSearchOpen })),
  openSearch: () => set({ isSearchOpen: true }),
  closeSearch: () => set({ isSearchOpen: false }),
  
  toggleMobileMenu: () => set((state) => ({ isMobileMenuOpen: !state.isMobileMenuOpen })),
  openMobileMenu: () => set({ isMobileMenuOpen: true }),
  closeMobileMenu: () => set({ isMobileMenuOpen: false }),
  
  hideAnnouncement: () => set({ isAnnouncementVisible: false }),
}));
