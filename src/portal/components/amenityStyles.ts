import type { AmenityStatusType } from '../data/types';

// Shared by the portal home "Building Status" strip and the Building page.
export const AMENITY_STYLES: Record<
  AmenityStatusType,
  { dot: string; chip: string; label: string; name: string }
> = {
  open: { dot: 'bg-green-600', chip: 'border-green-600/20 bg-green-50', label: 'text-green-700', name: 'Open' },
  limited: { dot: 'bg-amber-500', chip: 'border-amber-500/20 bg-amber-50', label: 'text-amber-700', name: 'Limited' },
  closed: { dot: 'bg-red-600', chip: 'border-red-600/20 bg-red-50', label: 'text-red-700', name: 'Closed' },
};
