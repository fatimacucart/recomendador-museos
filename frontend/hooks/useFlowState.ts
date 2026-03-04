import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Museum } from '../types/museum';
import { storage } from '../utils/storage';

interface Coordinates {
  lat: number;
  lng: number;
}

interface FlowState {
  museumType: string | null;
  pricing: 'free' | 'paid' | null;
  location: Coordinates | null;
  results: Museum[] | null;
}

interface FlowStateContextValue extends FlowState {
  setMuseumType: (value: string) => void;
  setPricing: (value: 'free' | 'paid') => void;
  setLocation: (value: Coordinates) => void;
  setResults: (items: Museum[]) => void;
  reset: () => void;
  isHydrated: boolean;
}

const DEFAULT_STATE: FlowState = {
  museumType: null,
  pricing: null,
  location: null,
  results: null,
};

const STORAGE_KEY = '@planrec/flow_state';

const FlowStateContext = createContext<FlowStateContextValue | null>(null);

export function FlowStateProvider({ children }: { children: React.ReactNode }): React.ReactElement {
  const [state, setState] = useState<FlowState>(DEFAULT_STATE);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    storage.getItem(STORAGE_KEY).then((raw) => {
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as Partial<FlowState>;
          setState((prev) => ({ ...prev, ...parsed }));
        } catch {
          // ignore corrupted storage
        }
      }
      setIsHydrated(true);
    });
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    void storage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state, isHydrated]);

  const setMuseumType = useCallback((museumType: string) => {
    setState((s) => ({
      ...s,
      museumType,
      pricing: null,
      results: null,
    }));
  }, []);

  const setPricing = useCallback((pricing: 'free' | 'paid') => {
    setState((s) => ({ ...s, pricing, results: null }));
  }, []);

  const setLocation = useCallback((location: Coordinates) => {
    setState((s) => ({ ...s, location, results: null }));
  }, []);

  const setResults = useCallback((results: Museum[]) => {
    setState((s) => ({ ...s, results }));
  }, []);

  const reset = useCallback(() => {
    setState(DEFAULT_STATE);
  }, []);

  const value: FlowStateContextValue = {
    ...state,
    setMuseumType,
    setPricing,
    setLocation,
    setResults,
    reset,
    isHydrated,
  };

  return React.createElement(FlowStateContext.Provider, { value }, children);
}

export function useFlowState(): FlowStateContextValue {
  const ctx = useContext(FlowStateContext);
  if (!ctx) {
    throw new Error('useFlowState must be used inside <FlowStateProvider>');
  }
  return ctx;
}
