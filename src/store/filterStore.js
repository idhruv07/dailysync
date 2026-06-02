import { create } from "zustand";

const useFilterStore = create((set) => ({
  filters: {
    user: "",
    project: "",
    sprint: "",
    status: "",
    priority: "",
    dateRange: { from: null, to: null },
  },
  setFilter: (key, value) =>
    set((state) => ({
      filters: {
        ...state.filters,
        [key]: value,
      },
    })),
  resetFilters: () =>
    set({
      filters: {
        user: "",
        project: "",
        sprint: "",
        status: "",
        priority: "",
        dateRange: { from: null, to: null },
      },
    }),
}));

export default useFilterStore;
