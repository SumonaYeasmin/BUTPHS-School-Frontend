import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { env } from '@/src/lib/env';

export interface UiState {
  sidebarCollapsed: boolean;
  commandPaletteOpen: boolean;
  enableFutureModules: boolean;
  selectedAcademicYearId: string | null;
}

const initialState: UiState = {
  sidebarCollapsed: false,
  commandPaletteOpen: false,
  enableFutureModules: env.NEXT_PUBLIC_ENABLE_FUTURE_MODULES,
  selectedAcademicYearId: null,
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    hydratePreferences(
      state,
      action: PayloadAction<{
        sidebarCollapsed: boolean;
        selectedAcademicYearId: string | null;
      }>
    ) {
      state.sidebarCollapsed = action.payload.sidebarCollapsed;
      state.selectedAcademicYearId = action.payload.selectedAcademicYearId;
    },
    setSelectedAcademicYear(state, action: PayloadAction<string>) {
      state.selectedAcademicYearId = action.payload;
    },
    toggleSidebar(state) {
      state.sidebarCollapsed = !state.sidebarCollapsed;
    },
    setCommandPaletteOpen(state, action: PayloadAction<boolean>) {
      state.commandPaletteOpen = action.payload;
    },
    setEnableFutureModules(state, action: PayloadAction<boolean>) {
      state.enableFutureModules = action.payload;
    },
  },
});

export const {
  hydratePreferences,
  setSelectedAcademicYear,
  toggleSidebar,
  setCommandPaletteOpen,
  setEnableFutureModules,
} = uiSlice.actions;

export default uiSlice.reducer;
