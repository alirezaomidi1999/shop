"use client";
import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  ShoppingBag,
  LayoutDashboard,
  Plus,
  Minus,
  X,
  Coffee,
  Search,
} from "lucide-react";
import { order } from "./actions";
import { fa, type Product } from "../lib/types";
import Mug from "./mug";
import { filterProducts, pageSize } from "../lib/catalog";

export default function Store({ products }: { products: Product[] }) {
  const router = useRouter();
  const [cart, setCart] = useState<Record<number, number>>({});
  const [query, setQuery] = useState("");
  const [available, setAvailable] = useState(false);
  const [sort, setSort] = useState("default");
  const [minimum, setMinimum] = useState("");
  const [maximum, setMaximum] = useState("");
  const [limit, setLimit] = useState(pageSize);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    function refresh() {
      router.refresh();
    }
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [router]);

  const selected = products.filter((p) => cart[p.id]);
  const total = selected.reduce((sum, p) => sum + cart[p.id] * p.price, 0);
  const count = selected.reduce((sum, p) => sum + cart[p.id], 0);
  const matches = filterProducts(products, {
    query,
    available,
    sort,
    minimum,
    maximum,
  });
  const visible = matches.slice(0, limit);
  const invalidRange = maximum !== "" && Number(minimum) > Number(maximum);
  function reset() {
    setQuery("");
    setAvailable(false);
    setSort("default");
    setMinimum("");
    setMaximum("");
    setLimit(pageSize);
  }

  function change(id: number, delta: number) {
    setMessage("");
    setCart((old) => ({ ...old, [id]: (old[id] || 0) + delta }));
  }
  async function submit() {
    setBusy(true);
    try {
      const id = await order(
        Object.fromEntries(selected.map((p) => [p.id, cart[p.id]])),
      );
      if (id) {
        setCart({});
        setMessage("سفارش شماره " + fa(id) + " ثبت شد.");
      } else setMessage("ثبت سفارش انجام نشد. موجودی کالاها را بررسی کنید.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main>
      <header>
        <strong>
          <Coffee />
          ماگینو
        </strong>
        <a href="/admin">
          <LayoutDashboard size={18} />
          مدیریت
        </a>
        <button onClick={() => dialog.current?.showModal()}>
          <ShoppingBag size={19} />
          سبد خرید <b>{fa(count)}</b>
        </button>
      </header>
      <section className="hero">
        <div>
          <h1>ماگ‌های سرامیکی</h1>
          <p>از لعاب‌های مات تا بافت‌های شیاردار</p>
          <a href="#products">مشاهده مجموعه</a>
        </div>
      </section>
      <section id="products" onChange={() => setLimit(pageSize)}>
        <div className="toolbar">
          <h2>
            محصولات <small aria-live="polite">({fa(matches.length)})</small>
          </h2>
          <label className="search">
            <Search size={19} />
            <input
              type="search"
              placeholder="جستجوی ماگ"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <select
            aria-label="مرتب‌سازی محصولات"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="default">مرتب‌سازی پیش‌فرض</option>
            <option value="cheap">کمترین قیمت</option>
            <option value="expensive">بیشترین قیمت</option>
            <option value="new">جدیدترین</option>
            <option value="volume">بیشترین حجم</option>
          </select>
        </div>
        <div className="filters">
          <label>
            قیمت از{" "}
            <input
              type="number"
              min="0"
              inputMode="numeric"
              placeholder="حداقل"
              value={minimum}
              onChange={(e) => setMinimum(e.target.value)}
            />
          </label>
          <label>
            تا{" "}
            <input
              type="number"
              min="0"
              inputMode="numeric"
              placeholder="حداکثر"
              value={maximum}
              onChange={(e) => setMaximum(e.target.value)}
            />{" "}
            تومان
          </label>
          <label>
            <input
              type="checkbox"
              checked={available}
              onChange={(e) => setAvailable(e.target.checked)}
            />
            فقط کالاهای موجود
          </label>
          <button className="clear" onClick={reset}>
            پاک کردن فیلترها
          </button>
        </div>
      </section>
      <section className="grid">
        {visible.map((p) => (
          <article key={p.id}>
            <div className="picture">
              <Mug id={p.image} />
            </div>
            <div className="line">
              <h3>{p.name}</h3>
              <small>{fa(p.volume)} میلی‌لیتر</small>
            </div>
            <div className="line">
              <strong>
                {fa(p.price)} <small>تومان</small>
              </strong>
              {cart[p.id] ? (
                <div className="step">
                  <button
                    disabled={cart[p.id] >= p.stock}
                    onClick={() => change(p.id, 1)}
                    aria-label="افزایش"
                  >
                    <Plus />
                  </button>
                  {fa(cart[p.id])}
                  <button onClick={() => change(p.id, -1)} aria-label="کاهش">
                    <Minus />
                  </button>
                </div>
              ) : (
                <button
                  disabled={!p.stock}
                  aria-label={"افزودن " + p.name}
                  onClick={() => change(p.id, 1)}
                >
                  {p.stock ? <Plus /> : "ناموجود"}
                </button>
              )}
            </div>
            <small>
              {p.stock ? fa(p.stock) + " عدد موجود" : "اتمام موجودی"}
            </small>
          </article>
        ))}
      </section>
      {!visible.length && (
        <p role="status">
          {invalidRange
            ? "حداقل قیمت باید کمتر یا برابر حداکثر قیمت باشد."
            : "ماگی با این مشخصات پیدا نشد."}
        </p>
      )}
      {matches.length > pageSize && (
        <div className="more">
          <small aria-live="polite">
            نمایش {fa(visible.length)} از {fa(matches.length)} محصول
          </small>
          {limit < matches.length && (
            <button onClick={() => setLimit((n) => n + pageSize)}>
              مشاهده بیشتر
            </button>
          )}
        </div>
      )}
      <dialog ref={dialog}>
        <div className="line">
          <h2>سبد خرید</h2>
          <button aria-label="بستن" onClick={() => dialog.current?.close()}>
            <X />
          </button>
        </div>
        {selected.map((p) => (
          <div className="line item" key={p.id}>
            <div>
              {p.name}
              <br />
              <small>
                {fa(p.price * cart[p.id])} تومان · موجودی {fa(p.stock)}
              </small>
            </div>
            <div className="step">
              <button
                disabled={busy || cart[p.id] >= p.stock}
                onClick={() => change(p.id, 1)}
              >
                <Plus />
              </button>
              {fa(cart[p.id])}
              <button disabled={busy} onClick={() => change(p.id, -1)}>
                <Minus />
              </button>
            </div>
          </div>
        ))}
        <p role="status">{message || (!count ? "سبد خرید خالی است." : "")}</p>
        {!!count && (
          <>
            <h3>جمع کل {fa(total)} تومان</h3>
            <button
              disabled={busy || selected.some((p) => cart[p.id] > p.stock)}
              onClick={submit}
            >
              ثبت سفارش
            </button>
          </>
        )}
      </dialog>
    </main>
  );
}
