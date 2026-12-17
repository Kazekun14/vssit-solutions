import fs from "node:fs";
import path from "node:path";
import { connection, NextResponse } from "next/server";

type Context = { params: Promise<{ folder: string; filename: string }> };

const SAFE_FILENAME = /^[a-f0-9-]+(?:\.png|\.jpg|\.jpeg|\.webp)$/i;

const IMAGE_MIME: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
};

export async function GET(_request: Request, context: Context) {
  await connection();

  const { folder, filename } = await context.params;

  // Software packages & quarantined uploads are strictly restricted from direct public access
  if (folder === "packages" || folder === "quarantine") {
    return NextResponse.json(
      {
        error:
          "Direct software file access is restricted. Approved downloads are served exclusively via /api/products/[id]/download.",
      },
      { status: 403 }
    );
  }

  if (folder !== "products" || !SAFE_FILENAME.test(filename)) {
    return NextResponse.json({ error: "File not found." }, { status: 404 });
  }

  const filePath = path.join(process.cwd(), "uploads", "products", filename);
  if (!fs.existsSync(filePath)) {
    return NextResponse.json({ error: "File not found." }, { status: 404 });
  }

  const buffer = fs.readFileSync(filePath);
  const ext = path.extname(filename).toLowerCase();
  const mime = IMAGE_MIME[ext] || "application/octet-stream";

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": mime,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
