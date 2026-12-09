import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { makeStore } from '@/src/store/store';
import { logout, setCredentials } from '@/src/store/slices/authSlice';
import { toggleSidebar } from '@/src/store/slices/uiSlice';

describe('Redux store lifecycle', () => {
  it('creates an isolated store for every provider/request boundary', () => {
    const firstStore = makeStore();
    const secondStore = makeStore();

    firstStore.dispatch(setCredentials({ accessToken: 'test-token' }));
    firstStore.dispatch(toggleSidebar());

    assert.equal(firstStore.getState().auth.isAuthenticated, true);
    assert.equal(firstStore.getState().ui.sidebarCollapsed, true);
    assert.equal(secondStore.getState().auth.isAuthenticated, false);
    assert.equal(secondStore.getState().ui.sidebarCollapsed, false);
  });

  it('keeps reducers deterministic when browser storage is unavailable', () => {
    const store = makeStore();

    assert.doesNotThrow(() => {
      store.dispatch(toggleSidebar());
      store.dispatch(logout());
    });

    const state = store.getState();
    assert.equal(state.ui.sidebarCollapsed, true);
    assert.equal(state.auth.accessToken, null);
  });
});
