import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "WhoHad — Split the bill by dish or equally";

export default function Preview() {
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        width: "100%",
        height: "100%",
        padding: 80,
        background: "#111",
        color: "white",
        fontSize: 48,
      }}
    >
      <strong>WhoHad</strong>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <strong style={{ fontSize: 112, letterSpacing: -6 }}>Who had the squid?</strong>
        <span style={{ color: "#ccc", marginTop: 24 }}>Split the bill by dish or equally.</span>
      </div>
    </div>,
    size,
  );
}
