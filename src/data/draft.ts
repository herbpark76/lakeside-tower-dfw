// Items marked `sample: true` in src/data are placeholders nobody has confirmed yet.
// false = hidden from visitors (launch setting). true = shown with "Sample" markers, for board review.
export const SHOW_UNCONFIRMED = false;

// The markers only make sense while unconfirmed content is showing.
export const SHOW_SAMPLE_MARKERS = SHOW_UNCONFIRMED;

export function confirmedOnly<T extends { sample?: boolean }>(items: T[]): T[] {
  return SHOW_UNCONFIRMED ? items : items.filter((item) => !item.sample);
}
