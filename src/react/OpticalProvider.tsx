'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  bindDelegatedPrismSpotlights,
  getOpticalConfig,
  initOpticalEngine,
  setOpticalConfig,
  setViewportOverlayState,
  subscribeOpticalConfig,
  type OpticalConfig,
  type OpticalInitOptions,
  type ResolvedOpticalConfig,
} from '../core/optical-engine';

export interface OpticalContextValue {
  config: ResolvedOpticalConfig;
  updateConfig: (patch: OpticalConfig) => ResolvedOpticalConfig;
  setOverlayOpen: (isOpen: boolean, viewportId?: string) => void;
  refractionMode: 'svg-refract' | 'css-fallback';
}

const OpticalContext = createContext<OpticalContextValue | null>(null);

export interface OpticalProviderProps extends OpticalInitOptions {
  children: ReactNode;
  /** Attach a single root-level delegated spotlight binder for all `.prism-hover` elements */
  enableDelegatedSpotlights?: boolean;
}

/**
 * Root client provider for React & Next.js App Router applications.
 * Pairs with `getOpticalInitScript()` inside `<head>` for zero-FOUC hydration.
 */
export function OpticalProvider({
  children,
  defaults,
  storageKey,
  injectSvgFilter = true,
  respectSystemReducedMotion = true,
  enableDelegatedSpotlights = true,
}: OpticalProviderProps) {
  const [config, setConfig] = useState<ResolvedOpticalConfig>(() => getOpticalConfig());
  const [refractionMode, setRefractionMode] = useState<'svg-refract' | 'css-fallback'>(
    'css-fallback'
  );

  useEffect(() => {
    const mode = initOpticalEngine({
      defaults,
      storageKey,
      injectSvgFilter,
      respectSystemReducedMotion,
    });
    setRefractionMode(mode);
    setConfig(getOpticalConfig());

    const unsubConfig = subscribeOpticalConfig(setConfig);
    const unsubSpotlight = enableDelegatedSpotlights
      ? bindDelegatedPrismSpotlights()
      : () => {};

    return () => {
      unsubConfig();
      unsubSpotlight();
    };
  }, [
    defaults,
    storageKey,
    injectSvgFilter,
    respectSystemReducedMotion,
    enableDelegatedSpotlights,
  ]);

  const updateConfig = useCallback(
    (patch: OpticalConfig) => setOpticalConfig(patch, storageKey ?? true),
    [storageKey]
  );

  const setOverlayOpen = useCallback((isOpen: boolean, viewportId?: string) => {
    setViewportOverlayState(isOpen, viewportId);
  }, []);

  const value = useMemo<OpticalContextValue>(
    () => ({ config, updateConfig, setOverlayOpen, refractionMode }),
    [config, updateConfig, setOverlayOpen, refractionMode]
  );

  return <OpticalContext.Provider value={value}>{children}</OpticalContext.Provider>;
}

export function useOpticalContext(): OpticalContextValue | null {
  return useContext(OpticalContext);
}

