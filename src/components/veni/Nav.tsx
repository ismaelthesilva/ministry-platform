"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, CalendarCheck, Home, Search, User } from "lucide-react";
import { passagePath, type Lang } from "@/features/bible";
import { BrandSeal } from "./Brand";
import { getStrings } from "./strings";
import { useDeviceState } from "./libraryStore";

/** Bottom tab bar on phones, side rail from tablet up. */
export function Nav({ defaultLang }: { defaultLang: Lang }) {
  const pathname = usePathname();
  const m = pathname.match(/^\/bible\/(pt|en)(?:\/|$)/);
  const lang: Lang = m ? (m[1] as Lang) : defaultLang;
  const t = getStrings(lang);
  const last = useDeviceState().library.history[0];
  const lastPath = last
    ? passagePath({ book: last.book, chapter: last.chapter }, last.lang)
    : "/bible";

  const items = [
    {
      href: "/bible",
      label: t.navHome,
      Icon: Home,
      active: pathname === "/bible",
    },
    {
      href: lastPath,
      label: t.navRead,
      Icon: BookOpen,
      active: /^\/bible\/(pt|en)\//.test(pathname),
    },
    {
      href: "/bible/search",
      label: t.navSearch,
      Icon: Search,
      active: pathname.startsWith("/bible/search"),
    },
    {
      href: "/bible/plans",
      label: t.navPlans,
      Icon: CalendarCheck,
      active: pathname.startsWith("/bible/plans"),
    },
    {
      href: "/bible/me",
      label: t.navMe,
      Icon: User,
      active: pathname.startsWith("/bible/me"),
    },
  ];

  return (
    <nav className="veni-nav" aria-label="Veni">
      <Link href="/bible" className="veni-brand" aria-label={t.appName}>
        <span className="veni-brand-mark" aria-hidden>
          <BrandSeal size={40} />
        </span>
        <span className="veni-brand-text">{t.appName}</span>
      </Link>
      <ul>
        {items.map(({ href, label, Icon, active }) => (
          <li key={label}>
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              data-active={active}
            >
              <Icon size={22} aria-hidden />
              <span>{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
