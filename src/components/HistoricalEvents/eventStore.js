import { create } from "zustand";
export const useHistoricalEventsStore = create((set) => ({
  open: false, pendingFocus: null,
  setOpen: (open) => set({ open }),
  requestFocus: (target) => set({ pendingFocus: { target, id: Date.now() + Math.random() } }),
  clearFocus: () => set({ pendingFocus: null }),
}));
