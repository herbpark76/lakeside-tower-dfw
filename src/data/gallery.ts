import type { Img } from '@/components/Img';

type ImageSlug = Parameters<typeof Img>[0]['slug'];

export type GalleryCategory =
  | 'The View'
  | 'The Tower'
  | 'Residences'
  | 'Amenities'
  | 'The Village'
  | 'The Trail';

export interface GalleryPhoto {
  src: ImageSlug;
  alt: string;
  caption: string;
  category: GalleryCategory;
  orientation: 'landscape' | 'portrait';
  span: 'tall' | 'wide' | 'normal';
}

export const categoryOrder: GalleryCategory[] = [
  'The View',
  'The Tower',
  'Residences',
  'Amenities',
  'The Village',
  'The Trail',
];

export const galleryPhotos: GalleryPhoto[] = [
  {
    src: 'hero-sunset',
    alt: 'Sunset over Lake Grapevine from Lakeside Tower',
    caption: 'Sunset over Lake Grapevine',
    category: 'The View',
    orientation: 'landscape',
    span: 'wide',
  },
  {
    src: 'lake-panorama',
    alt: 'Panoramic view of Lake Grapevine from the upper floors of Lakeside Tower',
    caption: 'The lake from the upper floors',
    category: 'The View',
    orientation: 'landscape',
    span: 'wide',
  },
  {
    src: 'balcony-sunset',
    alt: 'Sunset over Lake Grapevine from a balcony at Lakeside Tower',
    caption: 'The light you come home to',
    category: 'The View',
    orientation: 'portrait',
    span: 'tall',
  },
  {
    src: 'tower-aerial',
    alt: 'Aerial view of Lakeside Tower on the north shore of Lake Grapevine',
    caption: 'Lakeside Tower on the north shore',
    category: 'The Tower',
    orientation: 'landscape',
    span: 'normal',
  },
  {
    src: 'village-street',
    alt: 'The street and storefronts of Lakeside Village, a short walk from the tower',
    caption: 'Lakeside Village',
    category: 'The Village',
    orientation: 'portrait',
    span: 'tall',
  },
  {
    src: 'village-evening',
    alt: 'Evening atmosphere on the patio at Lakeside Village',
    caption: 'Evening on the patio',
    category: 'The Village',
    orientation: 'landscape',
    span: 'normal',
  },
  {
    src: 'village-daylight',
    alt: 'Daytime dining at Lakeside Village',
    caption: 'Lunch in the Village',
    category: 'The Village',
    orientation: 'landscape',
    span: 'normal',
  },
  {
    src: 'village-dining',
    alt: 'A restaurant table set for dinner at Lakeside Village',
    caption: 'Dinner, on foot',
    category: 'The Village',
    orientation: 'landscape',
    span: 'normal',
  },
  {
    src: 'village-signage',
    alt: 'The Tavern at Lakeside signage at Lakeside Village',
    caption: 'The Tavern at Lakeside',
    category: 'The Village',
    orientation: 'landscape',
    span: 'normal',
  },
  {
    src: 'trail-shoreline',
    alt: 'The Northshore Trail beginning at the edge of Lakeside Tower along Lake Grapevine',
    caption: 'Where the Northshore Trail begins',
    category: 'The Trail',
    orientation: 'landscape',
    span: 'wide',
  },
  {
    src: 'trail-woods',
    alt: 'Light through the trees on the Northshore Trail',
    caption: 'Twenty-two miles of shade',
    category: 'The Trail',
    orientation: 'landscape',
    span: 'normal',
  },
];

export const nonEmptyCategories: GalleryCategory[] = categoryOrder.filter((cat) =>
  galleryPhotos.some((p) => p.category === cat)
);
