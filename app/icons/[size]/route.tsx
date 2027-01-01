import { ImageResponse } from "next/og";

export async function GET(_: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size } = await params;
  const s = Math.min(Math.max(parseInt(size) || 192, 32), 1024);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center",
          background: "linear-gradient(135deg,#6366f1,#22d3ee)", color: "white", fontSize: s * 0.55, fontWeight: 800,
        }}
      >
        $
      </div>
    ),
    { width: s, height: s }
  );
}
