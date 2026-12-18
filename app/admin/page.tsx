import { products, recentOrders } from "../../lib/db";
import { fa } from "../../lib/types";
import { isAdmin, login, logout, save } from "../actions";
import Mug from "../mug";

export default async function Admin({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const params = await searchParams;
  if (!(await isAdmin()))
    return (
      <main className="login">
        <a href="/">فروشگاه ماگینو</a>
        <h1>ورود مدیر</h1>
        <form action={login}>
          <label>
            رمز مدیریت
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              required
            />
          </label>
          {params.error && <p>رمز مدیریت صحیح نیست.</p>}
          <button>ورود به داشبورد</button>
        </form>
      </main>
    );
  const list = await products();
  const orders = await recentOrders();
  return (
    <main className="admin">
      <header>
        <strong>داشبورد ماگینو</strong>
        <a href="/">فروشگاه</a>
        <form action={logout}>
          <button>خروج</button>
        </form>
      </header>
      <h2>مدیریت موجودی</h2>
      <p>
        {fa(list.length)} مدل · {fa(list.reduce((sum, p) => sum + p.stock, 0))}{" "}
        عدد در انبار
      </p>
      <p role="status">
        {params.saved
          ? "موجودی ذخیره شد."
          : params.changed
            ? "موجودی تغییر کرده، تعداد جدید را بررسی کنید."
            : params.invalid
              ? "یک عدد صحیح بین صفر و ۹۹۹۹۹۹ وارد کنید."
              : ""}
      </p>
      {list.map((p) => (
        <form className="row" action={save} key={p.id + "-" + p.stock}>
          <Mug id={p.id} />
          <strong>{p.name}</strong>
          <input type="hidden" name="id" value={p.id} />
          <input type="hidden" name="previous" value={p.stock} />
          <input
            type="number"
            aria-label={"موجودی " + p.name}
            name="stock"
            defaultValue={p.stock}
            required
            min="0"
            max="999999"
          />
          <button>ذخیره</button>
        </form>
      ))}
      <h2>آخرین سفارش‌ها</h2>
      {!orders.length && <p>هنوز سفارشی ثبت نشده است.</p>}
      {orders.map((o) => (
        <p key={String(o.id)}>
          سفارش {fa(Number(o.id))} · {String(o.summary)} · {fa(Number(o.total))}{" "}
          تومان
        </p>
      ))}
    </main>
  );
}
