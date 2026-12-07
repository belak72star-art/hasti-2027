import { destroySession, getCurrentUser, recordAuditLog } from "@/lib/auth";
import { getClientIp } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  await destroySession();
  if (user) {
    await recordAuditLog({
      actorUserId: user.id,
      actorEmail: user.email,
      action: "auth.logout",
      entityType: "user",
      entityId: user.id,
      ipAddress: getClientIp(request),
    });
  }
  return Response.json({ ok: true });
}
