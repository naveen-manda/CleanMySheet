import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { BRAND_INK, BRAND_ORANGE } from "@/lib/brand-mark";

export const alt = "CleanMySheet — Clean CSV and Excel in the browser. Nothing is uploaded.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const icon = await readFile(join(process.cwd(), "public/brand/icon.png"));
  const iconSrc = `data:image/png;base64,${icon.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          background: "#F6F0E8",
          color: BRAND_INK,
          padding: 80,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <img src={iconSrc} width={72} height={72} alt="" />
          <div style={{ display: "flex", fontSize: 42, fontWeight: 650, letterSpacing: -1.4 }}>
            <span>Clean</span>
            <span style={{ color: BRAND_ORANGE }}>My</span>
            <span>Sheet</span>
          </div>
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            fontSize: 58,
            fontWeight: 600,
            marginTop: 36,
            lineHeight: 1.08,
          }}
        >
          <div style={{ display: "flex" }}>Clean CSV & Excel</div>
          <div style={{ display: "flex" }}>in the browser.</div>
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 26,
            marginTop: 28,
            opacity: 0.72,
            maxWidth: 900,
          }}
        >
          Remove duplicates, fix dates, split names. Strict mode never uploads the file.
        </div>
      </div>
    ),
    { ...size },
  );
}
