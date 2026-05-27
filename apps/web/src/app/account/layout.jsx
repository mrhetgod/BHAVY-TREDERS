import { DashboardShell } from "@/components/dashboard-shell";
import { accountNavigation } from "@/lib/experience-data";

function AccountLayout({ children }) {
  return (
    <DashboardShell
      title="Customer Dashboard"
      subtitle="Manage repeat orders, GST invoices, quotations, support, addresses, and business account details from one workspace."
      navigation={accountNavigation}
      variant="account"
    >
      {children}
    </DashboardShell>
  );
}

export {
  AccountLayout as default
};
