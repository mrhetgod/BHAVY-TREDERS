import { notFound } from "next/navigation";
import { PageHero } from "@/components/page-hero";
import { portalRoles } from "@/lib/site-data";
const accessNotes = [
  "Operational data appears only after authenticated account access.",
  "Orders, quotes, invoices, and support activity are shown from saved business records.",
  "Administrative capabilities require a permitted staff role."
];
async function PortalRolePage({
  params
}) {
  const { role } = await params;
  const config = portalRoles[role];
  if (!config) {
    notFound();
  }
  return <div className="flex flex-col gap-6">
      <PageHero
    eyebrow="Account Access"
    title={config.title}
    description="This access path is available to approved account roles. Sign in to view your stored activity, or contact Bhavy Traders for account onboarding."
    ctaLabel="Sign In"
    ctaHref="/login"
  />
      <div className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
        <section className="section-frame rounded-[2rem] p-6">
          <h2 className="text-2xl font-bold text-[var(--primary-deep)]">Role overview</h2>
          <p className="mt-4 text-sm leading-7 text-[var(--muted)]">{config.summary}</p>
          <div className="mt-6 grid gap-4">
            {accessNotes.map((note) => <div key={note} className="rounded-[1.5rem] border border-[var(--border)] bg-white p-4">
                <p className="text-sm leading-7 text-[var(--muted)]">{note}</p>
              </div>)}
          </div>
        </section>
        <section className="section-frame rounded-[2rem] p-6">
          <h2 className="text-2xl font-bold text-[var(--primary-deep)]">Supported workflows</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {config.focus.map((item) => <div key={item} className="rounded-[1.4rem] border border-[var(--border)] bg-white px-4 py-3 text-sm font-semibold leading-7 text-[var(--foreground)]">
                {item}
              </div>)}
          </div>
        </section>
      </div>
    </div>;
}
export {
  PortalRolePage as default
};
