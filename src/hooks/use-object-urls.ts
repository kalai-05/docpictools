"use client";

import { useCallback, useEffect, useRef } from "react";

interface ObjectUrlManager {
  /** Creates an object URL for a Blob/File and tracks it for cleanup. */
  create: (source: Blob) => string;
  /** Revokes one URL early, e.g. when the user replaces or removes a file. */
  revoke: (url: string) => void;
  /** Revokes every URL created by this manager. */
  revokeAll: () => void;
}

/**
 * Tracks object URLs created for previews and downloads, and revokes any that
 * are still alive when the component unmounts. Call `create` from event
 * handlers (such as file selection) and keep the returned URL in state.
 */
export function useObjectUrls(): ObjectUrlManager {
  const urlsRef = useRef<Set<string>>(new Set());

  const create = useCallback((source: Blob) => {
    const url = URL.createObjectURL(source);
    urlsRef.current.add(url);
    return url;
  }, []);

  const revoke = useCallback((url: string) => {
    if (urlsRef.current.delete(url)) URL.revokeObjectURL(url);
  }, []);

  const revokeAll = useCallback(() => {
    urlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    urlsRef.current.clear();
  }, []);

  useEffect(() => revokeAll, [revokeAll]);

  return { create, revoke, revokeAll };
}
