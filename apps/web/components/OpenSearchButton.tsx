'use client';
import { openSearch } from '@/lib/search-open';

/** Opens the search box across the top, the same as the header magnifier and the Search tab. */
export function OpenSearchButton({ label }: { label: string }) {
  return (
    <button type="button" className="chip" onClick={openSearch} aria-haspopup="dialog">
      {label}
    </button>
  );
}
