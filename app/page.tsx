import Store from "./store";
import { products } from "../lib/db";

export const dynamic = "force-dynamic";

export default async function Home() {
  return <Store products={await products()} />;
}
