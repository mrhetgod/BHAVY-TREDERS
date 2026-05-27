import { DashboardShell } from "@/components/dashboard-shell";
import { AdminAuthGate } from "@/components/admin-auth-gate";
import { adminNavigation } from "@/lib/experience-data";

function AdminLayout({ children }) {
  return (
    <DashboardShell
      title="Admin Dashboard"
      subtitle="Oversee products, orders, quotations, payments, customers, inventory, complaints, reporting, and system-wide operations from one control plane."
      navigation={adminNavigation}
      variant="admin"
    >
      <AdminAuthGate>{children}</AdminAuthGate>
    </DashboardShell>
  );
}

export {
  AdminLayout as default
};
