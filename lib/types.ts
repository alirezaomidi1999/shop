export type Product = {
  id: number;
  name: string;
  price: number;
  stock: number;
  volume: number;
};

export function fa(value: number) {
  return value.toLocaleString("fa-IR");
}
