import Link from "next/link";

const EXPLORE_LINKS = [
  { href: "/Treks", label: "Treks" },
  { href: "/Nepal-Permits", label: "Permits & visas" },
  { href: "/PlanWithAI", label: "Plan with AI" },
  { href: "/Flights", label: "Flights" },
];

const TRIP_LINKS = [
  { href: "/Saved", label: "Saved" },
  { href: "/Wishlist", label: "Wishlist" },
  { href: "/Profile/plans", label: "My trips" },
  { href: "/Profile", label: "Profile" },
];

export default function SiteFooter() {
  return (
    <footer className="bg-slate-950 text-slate-400">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-[1.6fr_1fr_1fr]">
          <div>
            <Link href="/" className="inline-flex items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/brand/logo.png"
                alt="My Himalayan Trip"
                width={34}
                height={34}
                className="h-9 w-9 rounded-full object-cover"
              />
              <span className="text-base font-black text-white">
                My <span className="italic text-sky-400">Himalayan</span> Trip
              </span>
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-400">
              Treks, permits and planning for Nepal — routes, fees and
              itineraries in one place.
            </p>
          </div>

          <div>
            <p className="text-[11px] font-black uppercase tracking-[0.2em] text-slate-500">
              Explore
            </p>
            <ul className="mt-3 space-y-2 text-sm font-semibold">
              {EXPLORE_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="transition-colors hover:text-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-[11px] font-black uppercase tracking-[0.2em] text-slate-500">
              Your trip
            </p>
            <ul className="mt-3 space-y-2 text-sm font-semibold">
              {TRIP_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="transition-colors hover:text-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-white/10 pt-6 text-xs text-slate-500">
          <p>
            &copy; {new Date().getFullYear()} MyHimalayanTrip.com. Built for
            travellers across the Himalaya.
          </p>
        </div>
      </div>
    </footer>
  );
}
