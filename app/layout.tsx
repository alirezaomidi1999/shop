import "@fontsource-variable/vazirmatn";
import "./style.css";

export const metadata = { title: "ماگینو | فروشگاه ماگ سرامیکی" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
