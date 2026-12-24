/** One product in the header search's suggestion list, as GET /api/search/suggest returns it. */
export type SearchSuggestion = {
  slug: string;
  name: string;
  price: number;
  currency: string;
  imageUrl: string | null;
};
