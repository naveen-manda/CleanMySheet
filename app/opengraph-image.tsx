import { ImageResponse } from "next/og";

export const alt = "CleanMySheet — Clean CSV and Excel in the browser. Nothing is uploaded.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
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
          color: "#2C241E",
          padding: 80,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            fontSize: 22,
            letterSpacing: 6,
            textTransform: "uppercase",
            color: "#B8452A",
          }}
        >
          <div
            style={{
              display: "flex",
              width: 36,
              height: 36,
              alignItems: "center",
              justifyContent: "center",
              background: "#B8452A",
              color: "#F6F0E8",
              fontSize: 20,
              fontWeight: 700,
              letterSpacing: 0,
            }}
          >
            C
          </div>
          cleanmysheet.in
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            fontSize: 64,
            fontWeight: 600,
            marginTop: 22,
            lineHeight: 1.08,
          }}
        >
          <div style={{ display: "flex" }}>Clean CSV & Excel</div>
          <div style={{ display: "flex" }}>in the browser.</div>
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 28,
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
