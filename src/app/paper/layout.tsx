import type { Metadata } from "next";
import { appFontClassName } from "@/app/fonts";
import "@/app/globals.css";

export const metadata: Metadata = {
  title: "Festio",
  robots: { index: false, follow: false },
};

/**
 * The third root layout: a printable as it is printed, opened by the PDF
 * service alone. Of the app it has the fonts only: a simple card's second
 * line is set in them, as in the preview.
 */
export default function PaperRootLayout({ children }: LayoutProps<"/paper">) {
  return (
    <html className={appFontClassName}>
      <body>{children}</body>
    </html>
  );
}
