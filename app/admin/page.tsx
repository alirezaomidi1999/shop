import { products, recentOrders } from "../../lib/db";
import { fa } from "../../lib/types";
import { isAdmin, login, logout, save, addProduct } from "../actions";
import DeleteButton from "./delete-button";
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
      <h2>مدیریت محصولات</h2>
      <details className="newProduct" open={!!params.invalidProduct}>
        <summary>افزودن محصول جدید</summary>
        <form action={addProduct}>
          <div className="fields">
            <label>
              نام محصول
              <input name="name" required maxLength={60} pattern=".*\S.*" />
            </label>
            <label>
              قیمت (تومان)
              <input
                name="price"
                type="number"
                min="1"
                max="99999999"
                required
              />
            </label>
            <label>
              حجم (میلی‌لیتر)
              <input name="volume" type="number" min="1" max="9999" required />
            </label>
            <label>
              موجودی
              <input name="stock" type="number" min="0" max="999999" required />
            </label>
          </div>
          <fieldset>
            <legend>انتخاب تصویر محصول</legend>
            <div className="gallery">
              {Array.from({ length: 12 }, (_, i) => (
                <label key={i}>
                  <input
                    type="radio"
                    name="image"
                    value={i + 1}
                    aria-label={"تصویر " + fa(i + 1)}
                    defaultChecked={i === 0}
                  />
                  <Mug id={i + 1} />
                </label>
              ))}
            </div>
          </fieldset>
          <button>ثبت محصول</button>
        </form>
      </details>
      <p>
        {fa(list.length)} مدل · {fa(list.reduce((sum, p) => sum + p.stock, 0))}{" "}
        عدد در انبار
      </p>
      <p role="status">
        {params.added
          ? "محصول جدید ثبت شد."
          : params.removed
            ? "محصول حذف شد."
            : params.invalidProduct
              ? "نام و مقادیر محصول را بررسی کنید."
              : params.saved
                ? "موجودی ذخیره شد."
                : params.changed
                  ? "موجودی تغییر کرده، تعداد جدید را بررسی کنید."
                  : params.invalid
                    ? "یک عدد صحیح بین صفر و ۹۹۹۹۹۹ وارد کنید."
                    : ""}
      </p>
      {list.map((p) => (
        <div className="row" key={p.id + "-" + p.stock}>
          <Mug id={p.image} />
          <strong>
            {p.name}
            <small>
              {fa(p.price)} تومان · {fa(p.volume)} میلی‌لیتر
            </small>
          </strong>
          <form action={save}>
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
          <DeleteButton id={p.id} name={p.name} />
        </div>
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
