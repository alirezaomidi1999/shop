"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createHmac } from "node:crypto";
import { checkout, updateStock, insertProduct, deleteProduct } from "../lib/db";

function signature(expires: string) {
  return createHmac("sha256", process.env.ADMIN_PASSWORD!)
    .update(expires)
    .digest("hex");
}

export async function isAdmin() {
  const session = (await cookies()).get("admin")?.value;
  if (!session || !process.env.ADMIN_PASSWORD) return false;
  const [expires, token] = session.split(".");
  return Number(expires) > Date.now() && token === signature(expires);
}

export async function login(form: FormData) {
  if (
    !process.env.ADMIN_PASSWORD ||
    form.get("password") !== process.env.ADMIN_PASSWORD
  )
    redirect("/admin?error=1");
  const expires = String(Date.now() + 3600000);
  (await cookies()).set("admin", expires + "." + signature(expires), {
    httpOnly: true,
    sameSite: "lax",
    secure: !!process.env.VERCEL,
    maxAge: 3600,
  });
  redirect("/admin");
}

export async function logout() {
  (await cookies()).delete("admin");
  redirect("/");
}

export async function save(form: FormData) {
  if (!(await isAdmin())) redirect("/admin");
  const stock = String(form.get("stock"));
  if (!/^\d{1,6}$/.test(stock)) redirect("/admin?invalid=1");
  const ok = await updateStock(
    Number(form.get("id")),
    Number(stock),
    Number(form.get("previous")),
  );
  revalidatePath("/");
  redirect(ok ? "/admin?saved=1" : "/admin?changed=1");
}

export async function addProduct(form: FormData) {
  if (!(await isAdmin())) redirect("/admin");
  const name = String(form.get("name") ?? "").trim();
  function integer(field: string, min: number, max: number) {
    const raw = String(form.get(field) ?? "");
    const value = Number(raw);
    if (!/^\d+$/.test(raw) || value < min || value > max)
      redirect("/admin?invalidProduct=1");
    return value;
  }
  if (!name || name.length > 60) redirect("/admin?invalidProduct=1");
  await insertProduct({
    name,
    price: integer("price", 1, 99999999),
    volume: integer("volume", 1, 9999),
    stock: integer("stock", 0, 999999),
    image: integer("image", 1, 12),
  });
  revalidatePath("/");
  revalidatePath("/admin");
  redirect("/admin?added=1");
}

export async function removeProduct(form: FormData) {
  if (!(await isAdmin())) redirect("/admin");
  const id = Number(form.get("id"));
  if (!Number.isSafeInteger(id) || id < 1) redirect("/admin?changed=1");
  const removed = await deleteProduct(id);
  revalidatePath("/");
  revalidatePath("/admin");
  redirect(removed ? "/admin?removed=1" : "/admin?changed=1");
}

export async function order(cart: Record<string, number>) {
  try {
    const id = await checkout(cart);
    revalidatePath("/");
    revalidatePath("/admin");
    return id;
  } catch {
    revalidatePath("/");
    return null;
  }
}
