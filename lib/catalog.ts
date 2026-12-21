import type { Product } from "./types";

export const pageSize = 10;

type Filters = {
  query: string;
  minimum: string;
  maximum: string;
  available: boolean;
  sort: string;
};

export function filterProducts(products: Product[], filters: Filters) {
  const min = Number(filters.minimum);
  const max = filters.maximum === "" ? Infinity : Number(filters.maximum);
  const matches = products.filter(
    (p) =>
      p.name.includes(filters.query.trim()) &&
      (!filters.available || p.stock > 0) &&
      p.price >= min &&
      p.price <= max,
  );
  switch (filters.sort) {
    case "cheap":
      return matches.sort((a, b) => a.price - b.price);
    case "expensive":
      return matches.sort((a, b) => b.price - a.price);
    case "new":
      return matches.sort((a, b) => b.id - a.id);
    case "volume":
      return matches.sort((a, b) => b.volume - a.volume);
    default:
      return matches;
  }
}
