"use client";

import { Trash2 } from "lucide-react";
import { removeProduct } from "../actions";

export default function DeleteButton({
  id,
  name,
}: {
  id: number;
  name: string;
}) {
  return (
    <form
      action={removeProduct}
      onSubmit={(event) => {
        if (
          !window.confirm(
            `«${name}» از فروشگاه حذف شود؟ سفارش‌های قبلی حفظ می‌شوند.`,
          )
        )
          event.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button className="delete" aria-label={"حذف " + name} title="حذف محصول">
        <Trash2 size={18} />
      </button>
    </form>
  );
}
