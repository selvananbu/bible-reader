'use client';
import { useLayoutEffect } from 'react';

/** Once the page is running (labels now in the reader's language), stop the pre-load shimmer set by the head script. */
export function BootDone() {
  useLayoutEffect(() => {
    delete document.documentElement.dataset.boot;
  }, []);
  return null;
}
