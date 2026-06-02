// src/store/userDetailFilterStore.js
import { create } from "zustand";

const defaultFilters = {
  dateRange: { from: null, to: null },
  month: null, // format: "YYYY-MM"
  project: "All",
  module: "All",
  sprint: "All",
  status: [],
  priority: "All",
  onlyDelayed: false,
  onlyBlocked: false,
};

const useUserDetailFilterStore = create((set) => ({
  filters: { ...defaultFilters },
  setFilter: (key, value) =>
    set((state) => ({ filters: { ...state.filters, [key]: value } })),
  clearFilters: () => set({ filters: { ...defaultFilters } }),
}));

export default useUserDetailFilterStore;
