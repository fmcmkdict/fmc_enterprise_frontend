import { Outlet } from "react-router-dom";

export default function AuthLayout() {
  return (
    <div className="flex min-h-screen">
      <div className="relative hidden w-1/2 items-center justify-center p-12 md:flex">
        <img src="/images/backgrounds/login_image.png" alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-white/75" />
        <div className="relative z-10 max-w-md text-black">
          <p className="mb-2 text-5xl font-black tracking-tight">ALIS</p>
          <h1 className="mb-4 text-2xl font-semibold">Federal Medical Centre, Makurdi</h1>
          <p className="text-lg">Staff leave and payslip management.</p>
        </div>
      </div>
      <main className="flex flex-1 items-center justify-center bg-white p-6">
        <div className="w-full max-w-sm">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
