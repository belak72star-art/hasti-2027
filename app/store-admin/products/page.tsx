import { renderStoreAdminScreen } from "@/components/admin/StoreAdminServerPage";

export const dynamic = "force-dynamic";

export default async function StoreAdminProductsPage() {
  return renderStoreAdminScreen("products");
}
