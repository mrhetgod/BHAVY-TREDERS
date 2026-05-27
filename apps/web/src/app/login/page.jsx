import Link from "next/link";
import { PageHero } from "@/components/page-hero";
import { LoginForm } from "@/components/login-form";
import { portalRoles } from "@/lib/site-data";
import { pageMetadata } from "@/lib/seo";
const metadata = pageMetadata(
  "Login",
  "Login entry page for Bhavy Traders customers, dealers, sales users, and admins."
);
function LoginPage() {
  return <div className="flex flex-col gap-6">
      <PageHero
    eyebrow="Client Login"
    title="Role-based access for customers, dealers, sales, and operations teams."
    description="The platform uses secure sessions, email verification during registration, and role-scoped interfaces to protect business data."
    ctaLabel="Create Customer Account"
    ctaHref="/register"
  />
      <LoginForm />
      <div className="grid gap-6 lg:grid-cols-3">
        {Object.entries(portalRoles).map(([key, role]) => <Link key={key} href={`/portal/${key}`} className="section-frame rounded-[2rem] p-6 transition hover:-translate-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--primary)]">
              Portal role
            </p>
            <h2 className="mt-4 text-2xl font-bold text-[var(--primary-deep)]">{role.title}</h2>
            <p className="mt-4 text-sm leading-7 text-[var(--muted)]">{role.summary}</p>
          </Link>)}
      </div>
    </div>;
}
export {
  LoginPage as default,
  metadata
};
