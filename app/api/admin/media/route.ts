import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { desc, eq } from "drizzle-orm";
import { db, uploadedMedia } from "@/db";
import { handleAuthRouteError, requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

const ALLOWED_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

export async function GET() {
  try {
    await requireAdmin();
    const items = await db.select().from(uploadedMedia).orderBy(desc(uploadedMedia.createdAt));
    return Response.json({ items });
  } catch (err) {
    return handleAuthRouteError(err);
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return Response.json({ error: "فایل تصویری انتخاب نشده است." }, { status: 400 });
    }

    const ext = ALLOWED_MIME[file.type];
    if (!ext) {
      return Response.json(
        { error: "فقط فرمت‌های تصویری JPG، PNG و WEBP مجاز هستند." },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > MAX_SIZE_BYTES) {
      return Response.json(
        { error: "حداکثر حجم مجاز فایل ۵ مگابایت است." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Basic magic bytes validation
    const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8;
    const isPng =
      buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
    const isWebp =
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP";

    if (!isJpeg && !isPng && !isWebp) {
      return Response.json({ error: "محتوای فایل تصویر معتبر نیست." }, { status: 400 });
    }

    const uploadDir = path.join(process.cwd(), "public", "uploads");
    await fs.mkdir(uploadDir, { recursive: true });

    const safeName = `hasti-${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${ext}`;
    const fullPath = path.join(uploadDir, safeName);
    await fs.writeFile(fullPath, buffer);

    const publicUrl = `/uploads/${safeName}`;
    const [record] = await db
      .insert(uploadedMedia)
      .values({
        fileName: safeName,
        originalName: file.name.slice(0, 180),
        mimeType: file.type,
        sizeBytes: file.size,
        url: publicUrl,
        uploadedByUserId: admin.id,
      })
      .returning();

    return Response.json({ item: record }, { status: 201 });
  } catch (err) {
    return handleAuthRouteError(err);
  }
}

export async function DELETE(request: Request) {
  try {
    await requireAdmin();
    const id = Number(new URL(request.url).searchParams.get("id"));
    if (!Number.isInteger(id) || id <= 0) return Response.json({ error: "Invalid ID" }, { status: 400 });

    const [item] = await db.select().from(uploadedMedia).where(eq(uploadedMedia.id, id)).limit(1);
    if (!item) return Response.json({ error: "Not found" }, { status: 404 });

    if (item.url.startsWith("/uploads/")) {
      const target = path.join(process.cwd(), "public", "uploads", path.basename(item.fileName));
      await fs.unlink(target).catch(() => null);
    }

    await db.delete(uploadedMedia).where(eq(uploadedMedia.id, id));
    return Response.json({ ok: true });
  } catch (err) {
    return handleAuthRouteError(err);
  }
}
