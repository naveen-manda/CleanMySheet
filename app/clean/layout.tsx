import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata({
  title: "Open the spreadsheet cleaner",
  description:
    "Clean CSV and Excel in your browser: scan issues, apply recipes, preview the diff, export. Strict mode does not upload your file.",
  path: "/clean",
  keywords: ["online spreadsheet cleaner", "csv cleaner tool", "excel cleaner app"],
});

export default function CleanLayout({ children }: { children: React.ReactNode }) {
  return children;
}
