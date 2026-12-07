import { notFound } from "next/navigation";
import { renderStoreAdminScreen } from "@/components/admin/StoreAdminServerPage";
import type { AdminSectionKey } from "@/components/admin/AdminConsole";

export const dynamic = "force-dynamic";

const ALLOWED_SECTIONS: Record<string, AdminSectionKey> = {
  appearance: "appearance",
  texts: "texts",
  categories: "categories",
  attributes: "attributes",
  reviews: "reviews",
  reports: "reports",
  webhooks: "webhooks",
  status: "status",
};

export default async function StoreAdminDynamicSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const mapped = ALLOWED_SECTIONS[(section || "").toLowerCase()];
  if (!mapped) {
    notFound();
  }
  return renderStoreAdminScreen(mapped);
}
