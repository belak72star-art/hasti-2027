import React from "react";
import { getCurrentUser } from "@/lib/auth";
import { AdminConsole, type AdminSectionKey } from "./AdminConsole";
import { AdminAuthGuardView } from "./AuthGuard";

export async function renderStoreAdminScreen(section: AdminSectionKey) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return (
      <AdminAuthGuardView
        currentRole={user?.role ?? null}
        currentEmail={user?.email ?? null}
      />
    );
  }
  return <AdminConsole initialSection={section} />;
}
