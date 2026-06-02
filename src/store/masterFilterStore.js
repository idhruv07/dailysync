// src/store/masterFilterStore.js
import { create } from "zustand";

const defaultFilters = {
  users: [],        // [] = All
  projects: [],
  modules: [],
  sprints: [],
  statuses: [],
  priorities: [],
  dateRange: { from: null, to: null },
  month: null,      // "YYYY-MM"
  viewMode: "Summary",
};

const useMasterFilterStore = create((set) => ({
  filters: { ...defaultFilters },
  pending: { ...defaultFilters },  // staged before Apply
  setFilter: (key, value) =>
    set((s) => ({ pending: { ...s.pending, [key]: value } })),
  applyFilters: () =>
    set((s) => ({ filters: { ...s.pending } })),
  clearFilters: () =>
    set({ filters: { ...defaultFilters }, pending: { ...defaultFilters } }),
}));

export default useMasterFilterStore;
