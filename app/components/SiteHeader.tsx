"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { Sparkles, Menu, X, User, Map, Heart, LogOut, Calendar, Bookmark } from "lucide-react";
import AuthButtons from "./AuthButtons";
import PermitSearch from "./permits/PermitSearch";

export default function SiteHeader() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const isTreksList = pathname === "/Treks";
  const isTrekDetail = pathname?.startsWith("/Trek_Review-") ?? false;
  const isPermitsSubpage = pathname?.startsWith("/Nepal-Permits/") ?? false;
  // Listing: transparent for the whole page (header scrolls away).
  // Trek detail: transparent at the top, solid once the reader scrolls.
  const overHero = isTreksList || (isTrekDetail && !scrolled);

  // Trek detail turns the header solid after a short scroll.
  useEffect(() => {
    if (!isTrekDetail) return;
    // Restored scroll (anchor links, back navigation) should start solid.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setScrolled(window.scrollY > 24);
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [isTrekDetail]);

  // The planner chat is a full-screen workspace: no site chrome
  const isChatWorkspace = pathname?.startsWith("/PlanWithAI/chat");

  // Close the sheet on navigation (external route change, not render state).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMenuOpen(false);
  }, [pathname]);

  // Lock the page while the sheet is open
  useEffect(() => {
    if (!menuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [menuOpen]);

  if (isChatWorkspace) return null;

  const navItems = [
    { href: "/Flights", label: "Flights" },
    { href: "/Treks", label: "Treks" },
    { href: "/Nepal-Permits", label: "Permits" },
  ];

  return (
    <header
      className={`${isTreksList ? "absolute" : "fixed"} top-0 left-0 right-0 z-50 transition-colors duration-150 ${
        overHero
          ? "bg-gradient-to-b from-black/45 via-black/15 to-transparent"
          : "bg-white border-b border-slate-200 shadow-xs"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 cursor-pointer shrink-0">
          <img
            src="/images/brand/logo.png"
            alt="My Himalayan Trip"
            width={36}
            height={36}
            className="w-9 h-9 rounded-full object-cover"
          />
          <div className="flex items-baseline">
            <span
              className={`text-lg sm:text-xl font-extrabold tracking-tight ${overHero ? "text-over-photo" : "text-slate-900"}`}
              style={{
                color: overHero ? "#ffffff" : "#0f172a",
                WebkitTextStroke: overHero ? "1.1px #ffffff" : undefined,
              }}
            >
              My
            </span>
            <span className={`text-lg sm:text-xl font-black italic mx-1.5 ${overHero ? "text-white text-over-photo" : "text-sky-600"}`}>
              Himalayan
            </span>
            <span
              className={`text-lg sm:text-xl font-extrabold tracking-tight ${overHero ? "text-over-photo" : "text-slate-900"}`}
              style={{
                color: overHero ? "#ffffff" : "#0f172a",
                WebkitTextStroke: overHero ? "1.1px #ffffff" : undefined,
              }}
            >
              Trip
            </span>
            <span className={`text-xs font-black italic ml-1 ${overHero ? "text-white/80 text-over-photo" : "text-sky-600"}`}>
              .com
            </span>
          </div>
        </Link>

        {/* Permit search lives in the header on category/subcategory/permit pages */}
        {isPermitsSubpage && (
          <div className="hidden w-[38rem] shrink-0 xl:block">
            <PermitSearch popularPermits={[]} variant="header" />
          </div>
        )}

        {/* NAV */}
        <nav
          className={`hidden lg:flex items-center gap-1 whitespace-nowrap ${
            isPermitsSubpage ? "xl:hidden" : ""
          }`}
        >
          <Link
            href="/PlanWithAI"
            className={`flex items-center gap-1.5 whitespace-nowrap text-xs font-extrabold px-3 py-1.5 rounded-full transition-colors ${
              overHero ? "text-white text-over-photo hover:text-white" : "text-slate-800 hover:text-sky-900"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 ai-sparkle-rainbow ai-sparkle" />
            <span>Plan with AI</span>
          </Link>
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`text-sm font-bold px-3 py-2 rounded-2xl transition-colors ${
                overHero
                  ? "text-white/90 text-over-photo hover:text-white hover:bg-white/15"
                  : "text-slate-700 hover:text-sky-600 hover:bg-slate-200"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Right */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden md:block">
            <AuthButtons overHero={overHero} />
          </div>

          {/* Mobile menu trigger */}
          <button
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            aria-expanded={menuOpen}
            className={`lg:hidden -mr-1 w-11 h-11 flex items-center justify-center rounded-full transition-colors ${
              overHero ? "text-white hover:bg-white/15" : "text-slate-700 hover:bg-slate-100 active:bg-slate-200"
            }`}
          >
            <Menu className="w-6 h-6" />
          </button>
        </div>
      </div>

      {/* Mobile sheet */}
      {menuOpen && (
        <div className="lg:hidden fixed inset-0 z-[60]">
          <div
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]"
            onClick={() => setMenuOpen(false)}
            aria-hidden
          />

          <div className="absolute right-0 top-0 h-full w-full max-w-sm bg-white shadow-2xl flex flex-col animate-in slide-in-from-right duration-200">
            <div
              className="flex items-center justify-between px-5 py-3 border-b border-slate-100 shrink-0"
              style={{ paddingTop: "calc(0.75rem + env(safe-area-inset-top))" }}
            >
              <span className="text-sm font-black text-slate-900">Menu</span>
              <button
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
                className="w-11 h-11 -mr-2 flex items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-2">
              <Link
                href="/PlanWithAI"
                className="flex items-center gap-2 my-2 px-3 py-3 rounded-xl bg-sky-50 text-sky-700 font-extrabold text-sm"
              >
                <Sparkles className="w-4 h-4" />
                Plan with AI
              </Link>

              <nav className="flex flex-col">
                {navItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`py-3 text-[15px] font-semibold border-b border-slate-100 ${
                      pathname === item.href ? "text-sky-600" : "text-slate-800"
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>

              <div className="mt-4 flex flex-col">
                {session?.user ? (
                  <>
                    <Link href="/Profile" className="flex items-center gap-3 py-3 text-[15px] font-semibold text-slate-700 border-b border-slate-100">
                      <User className="w-4 h-4 text-slate-400" /> Profile
                    </Link>
                    <Link href="/Profile/plans" className="flex items-center gap-3 py-3 text-[15px] font-semibold text-slate-700 border-b border-slate-100">
                      <Map className="w-4 h-4 text-slate-400" /> My Trips
                    </Link>
                    <Link href="/Wishlist" className="flex items-center gap-3 py-3 text-[15px] font-semibold text-slate-700 border-b border-slate-100">
                      <Heart className="w-4 h-4 text-slate-400" /> Wishlist
                    </Link>
                    <Link href="/Saved" className="flex items-center gap-3 py-3 text-[15px] font-semibold text-slate-700 border-b border-slate-100">
                      <Bookmark className="w-4 h-4 text-slate-400" /> Saved
                    </Link>
                    <Link href="/Bookings" className="flex items-center gap-3 py-3 text-[15px] font-semibold text-slate-700 border-b border-slate-100">
                      <Calendar className="w-4 h-4 text-slate-400" /> Bookings
                    </Link>
                    <button
                      onClick={() => signOut({ callbackUrl: "/" })}
                      className="flex items-center gap-3 py-3 text-[15px] font-semibold text-red-600 text-left"
                    >
                      <LogOut className="w-4 h-4" /> Sign out
                    </button>
                  </>
                ) : (
                  <>
                    <Link href="/login" className="py-3 text-[15px] font-semibold text-slate-800 border-b border-slate-100">
                      Log in
                    </Link>
                    <Link href="/signup" className="mt-3 py-3 rounded-xl bg-sky-600 text-white text-center text-sm font-extrabold">
                      Sign up
                    </Link>
                  </>
                )}
              </div>
            </div>

          </div>
        </div>
      )}
    </header>
  );
}
