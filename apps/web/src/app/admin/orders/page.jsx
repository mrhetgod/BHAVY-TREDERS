import { AdminOrdersClient } from "@/components/admin-orders-client";

function AdminOrdersPage() {
  return (
    <section className="table-panel rounded-[2rem] p-6">
      <h1 className="text-3xl font-black text-[var(--primary-deep)]">Order Management</h1>
      <p className="mt-3 max-w-3xl text-sm leading-7 text-[var(--muted)]">
        Admin status changes map to the same order record customers see in their account timeline. Use Packaging Complete after packing is finished and before dispatch.
      </p>
      <div className="mt-6">
        <AdminOrdersClient />
      </div>
    </section>
  );
}

export {
  AdminOrdersPage as default
};
