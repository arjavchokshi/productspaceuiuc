"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_LINKS = [
  { label: "home", href: "/" },
  { label: "fellowship", href: "/fellowship" },
  { label: "projects", href: "/projects" },
  // Hackathon lives on its own site; open it in a new tab.
  { label: "hackathon", href: "https://productspacehackathon.com", external: true },
  { label: "mission", href: "/about" },
];

const externalProps = (link: { external?: boolean }) =>
  link.external ? { target: "_blank", rel: "noopener noreferrer" } : {};

const navLinkVariant = (i: number) => ({
  hidden: { opacity: 0, y: -20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.4,
      delay: 0.05 * i,
      ease: [0.25, 0.46, 0.45, 0.94],
    },
  },
  exit: { opacity: 0, y: -20, transition: { duration: 0.25 } },
});

export default function Navbar() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navRef = useRef<HTMLElement | null>(null);
  const isHiddenRef = useRef(false);
  const lastScrollYRef = useRef(0);

  const closeMenu = () => setMobileMenuOpen(false);

  const isActive = (link: { href: string; external?: boolean }) =>
    !link.external && pathname === link.href;

  useEffect(() => {
    lastScrollYRef.current = window.scrollY;

    const showNav = () => {
      if (isHiddenRef.current && navRef.current) {
        isHiddenRef.current = false;
        navRef.current.style.transform = "translate3d(0, 0, 0)";
      }
    };

    const hideNav = () => {
      if (!isHiddenRef.current && navRef.current) {
        isHiddenRef.current = true;
        navRef.current.style.transform = "translate3d(0, -100%, 0)";
      }
    };

    const handleScroll = () => {
      const currentY = window.scrollY;
      const delta = currentY - lastScrollYRef.current;

      if (currentY < 48 || delta < -4) {
        showNav();
      } else if (delta > 8 && currentY > 64) {
        hideNav();
      }

      lastScrollYRef.current = currentY;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = "hidden";
      if (navRef.current) {
        isHiddenRef.current = false;
        navRef.current.style.transform = "translate3d(0, 0, 0)";
      }
    } else {
      document.body.style.overflow = "";
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileMenuOpen]);

  return (
    <>
      <nav
        ref={navRef}
        className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between md:grid md:grid-cols-3 px-6 py-2.5 md:py-2 bg-[#f5f3ff]/90 backdrop-blur-md border-b border-black/5 transition-transform duration-300 ease-out will-change-transform"
        style={{
          transform: "translate3d(0, 0, 0)",
        }}
      >
        {/* Brand mark */}
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-bold tracking-tight text-black hover:text-violet-700 transition-colors justify-self-start"
          aria-label="Product Space UIUC Home"
        >
          <img
            src="/logo.png"
            alt=""
            className="h-5 w-auto object-contain"
          />
          <span>product space</span>
        </Link>

        {/* Desktop nav links */}
        <div className="hidden md:flex items-center justify-center gap-6 lg:gap-8 justify-self-center">
          {NAV_LINKS.map((link) => {
            const active = isActive(link);
            return (
              <Link
                key={link.label}
                href={link.href}
                {...externalProps(link)}
                aria-current={active ? "page" : undefined}
                className={`text-sm font-bold tracking-tight transition-colors duration-200 ${
                  active
                    ? "text-violet-700"
                    : "text-black hover:text-violet-700"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </div>

        {/* Desktop right spacer for centered links */}
        <div className="hidden md:block" aria-hidden />

        {/* Mobile burger button */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="md:hidden flex flex-col justify-center items-center w-10 h-10 -mr-2 gap-1.5"
          aria-label="Open menu"
          aria-expanded={mobileMenuOpen}
        >
          <span className="block w-6 h-0.5 bg-black rounded-full" />
          <span className="block w-6 h-0.5 bg-black rounded-full" />
          <span className="block w-6 h-0.5 bg-black rounded-full" />
        </button>
      </nav>

      {/* Mobile full-screen menu overlay */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: "-100%" }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: "-100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed inset-0 z-[60] md:hidden bg-[#f5f3ff] flex flex-col items-center justify-center gap-2 pt-16 pb-24"
          >
            <button
              type="button"
              onClick={closeMenu}
              className="absolute top-4 right-4 w-10 h-10 flex items-center justify-center"
              aria-label="Close menu"
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
            {NAV_LINKS.map((link, i) => {
              const active = isActive(link);
              return (
                <motion.div
                  key={link.label}
                  variants={navLinkVariant(i)}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                >
                  <Link
                    href={link.href}
                    {...externalProps(link)}
                    aria-current={active ? "page" : undefined}
                    onClick={closeMenu}
                    className={`block py-4 text-2xl font-bold tracking-tight transition-colors ${
                      active
                        ? "text-violet-700"
                        : "text-black hover:text-violet-700"
                    }`}
                  >
                    {link.label}
                  </Link>
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
