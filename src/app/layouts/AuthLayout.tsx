import { CalendarCheck2, FileCheck2, ShieldCheck } from "lucide-react";
import { Outlet } from "react-router-dom";

const highlights = [
  { icon: CalendarCheck2, label: "Leave tracking" },
  { icon: FileCheck2, label: "Verified payslips" },
  { icon: ShieldCheck, label: "Role-based access" },
];

export default function AuthLayout() {
  const year = new Date().getFullYear();

  return (
    <div className="bg-background grid min-h-screen lg:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)]">
      {/* Left visual brand panel */}
      <aside className="relative hidden p-4 lg:flex xl:p-5">
        <div className="relative flex w-full flex-col justify-between overflow-hidden rounded-3xl bg-[#0b1f30] shadow-xl ring-1 ring-black/5">
          <img
            src="/images/backgrounds/login_image.png"
            alt="Healthcare and administrative staff collaborating at Federal Medical Centre, Makurdi"
            className="absolute inset-0 h-full w-full object-cover object-[center_18%] transition-transform duration-700"
          />

          {/* Subtle top vignette for header legibility + deep bottom gradient for copy */}
          <div className="absolute inset-0 bg-gradient-to-b from-[#0b1f30]/65 via-transparent to-[#081724]/95" />
          <div className="absolute inset-0 bg-gradient-to-tr from-teal-950/60 via-transparent to-transparent" />

          {/* Top brand lockup */}
          <div className="relative z-10 flex items-center justify-between p-8 xl:p-10">
            <div className="flex items-center gap-3.5">
              <img
                src="/images/backgrounds/logo.jpeg"
                alt=""
                className="size-11 shrink-0 rounded-xl bg-white object-contain shadow-sm"
              />
              <div className="leading-tight text-white">
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold tracking-tight">
                    Staff
                  </span>
                  <span className="rounded-full bg-teal-400/20 px-2 py-0.5 text-[11px] font-medium text-teal-100 ring-1 ring-teal-300/30 backdrop-blur-sm">
                    e-Platform
                  </span>
                </div>
                <p className="text-xs text-white/80">
                  Federal Medical Centre, Makurdi
                </p>
              </div>
            </div>
          </div>

          {/* Bottom editorial copy & highlights */}
          <div className="relative z-10 p-8 pt-16 xl:p-10 xl:pt-20">
            <div className="max-w-lg space-y-5">
              <h1 className="text-3xl font-semibold tracking-tight text-balance text-white xl:text-[2.25rem] xl:leading-[1.15]">
                Empowering the people who care for our community.
              </h1>
              <p className="text-[15px] leading-relaxed text-white/80">
                A secure self-service portal built for clinical, administrative,
                and management teams across Federal Medical Centre, Makurdi.
              </p>

              <div className="flex flex-wrap gap-2.5 pt-2">
                {highlights.map(({ icon: Icon, label }) => (
                  <div
                    key={label}
                    className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white/95 ring-1 ring-white/15 backdrop-blur-md"
                  >
                    <Icon className="size-3.5 text-teal-300" />
                    <span>{label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Right form panel */}
      <div className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-slate-50/60 px-6 py-8 sm:px-10 lg:px-12">
        {/* Subtle decorative background wash */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 -right-32 size-[420px] rounded-full bg-teal-500/[0.06] blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -left-24 size-[360px] rounded-full bg-slate-900/[0.04] blur-3xl"
        />

        {/* Mobile / tablet brand header */}
        <header className="relative z-10 flex items-center gap-3 lg:hidden">
          <img
            src="/images/backgrounds/logo.jpeg"
            alt=""
            className="size-10 shrink-0 rounded-xl bg-white object-contain shadow-sm"
          />
          <div className="leading-tight">
            <div className="flex items-center gap-2">
              <span className="text-base font-bold tracking-tight text-slate-900">
                ALIS
              </span>
              <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-medium text-teal-700 ring-1 ring-teal-200/80">
                e-Platform
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Federal Medical Centre, Makurdi
            </p>
          </div>
        </header>

        {/* Centered auth card / outlet */}
        <main className="relative z-10 mx-auto flex w-full max-w-[420px] flex-1 items-center py-10">
          <div className="w-full rounded-2xl border border-slate-200/80 bg-white p-7 shadow-[0_12px_40px_-16px_rgba(15,36,56,0.12)] sm:p-9">
            <Outlet />
          </div>
        </main>

        {/* Quiet footer */}
        <footer className="relative z-10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <p>&copy; {year} Federal Medical Centre, Makurdi</p>
          <p className="inline-flex items-center gap-1.5 text-slate-400">
            <ShieldCheck className="size-3.5 text-teal-600/80" />
            Authorised staff portal
          </p>
        </footer>
      </div>
    </div>
  );
}
