import { renderStoreAdminScreen } from "@/components/admin/StoreAdminServerPage";

export const dynamic = "force-dynamic";

export default async function StoreAdminSettingsPage() {
  return renderStoreAdminScreen("settings");
}
