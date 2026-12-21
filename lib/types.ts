export type Product = {
  id: number;
  image: number;
  name: string;
  price: number;
  stock: number;
  volume: number;
};

export function fa(value: number) {
  return value.toLocaleString("fa-IR");
}
