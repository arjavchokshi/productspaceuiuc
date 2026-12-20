"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import "./WhereWeGoSection.css";

const LOGOS = [
  { file: "accenture.png", name: "Accenture" },
  { file: "Apple_logo_black.svg", name: "Apple" },
  { file: "bcg.png", name: "BCG" },
  { file: "blackrock.png", name: "BlackRock" },
  { file: "cisco.png", name: "Cisco" },
  { file: "ey.png", name: "EY" },
  { file: "google.png", name: "Google" },
  { file: "ibm.png", name: "IBM" },
  { file: "meta.png", name: "Meta" },
  { file: "microsoft.png", name: "Microsoft" },
  { file: "pwc.png", name: "PwC" },
  { file: "Rivian-Logo.png", name: "Rivian" },
  { file: "robinhood.png", name: "Robinhood" },
  { file: "spacex.png", name: "SpaceX" },
  { file: "statefarm.png", name: "State Farm" },
  { file: "synchrony.png", name: "Synchrony" },
  { file: "TikTok-Logomark&Wordmark-Vertical-Logo.wine.svg", name: "TikTok" },
  { file: "uber.png", name: "Uber" },
  { file: "united.png", name: "United Airlines" },
  { file: "visa.png", name: "Visa" },
];

const EXTERNAL_LOGO_URLS: Record<string, string> = {};

// Staggered rows: alternating 5 and 4 per row
const ROWS = [
  LOGOS.slice(0, 5),
  LOGOS.slice(5, 9),
  LOGOS.slice(9, 14),
  LOGOS.slice(14, 18),
  LOGOS.slice(18, 20),
];

function LogoBubble({
  logo,
  index,
}: {
  logo: (typeof LOGOS)[number];
  index: number;
}) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, scale: 0.6 },
        visible: {
          opacity: 1,
          scale: 1,
          transition: { duration: 0.3, delay: index * 0.03, ease: "easeOut" },
        },
      }}
      whileHover={{ scale: 1.1 }}
      transition={{ type: "spring", stiffness: 400, damping: 25 }}
      className="where-we-go-logo-wrap"
    >
      <div
        className="logo-cell logo-float"
        title={logo.name}
        style={{
          animationDelay: `${(index % 6) * 0.4}s`,
        }}
      >
        <img
          src={
            EXTERNAL_LOGO_URLS[logo.file] ??
            `/logos/${encodeURIComponent(logo.file)}`
          }
          alt={logo.name}
          loading="lazy"
          decoding="async"
          className="logo-img"
        />
      </div>
    </motion.div>
  );
}

export default function WhereWeGoSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: "100px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="where-we-go"
      className={`relative w-full bg-[#e5e3e0] py-10 md:py-14 overflow-hidden ${
        inView ? "" : "where-we-go-paused"
      }`}
    >
      <div className="where-we-go-layout">
        {/* Text above everything */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
          variants={{
            hidden: { opacity: 0, y: 16 },
            visible: {
              opacity: 1,
              y: 0,
              transition: { duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] },
            },
          }}
          className="where-we-go-center"
        >
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold tracking-tight text-black text-center">
            Where We Go
          </h2>
          <p className="text-base md:text-lg text-black/70 leading-relaxed text-center max-w-3xl mx-auto mt-4">
            Our members work at top tech companies including FAANG+, exciting
            startups, and some have gone on to become founders themselves.
          </p>
        </motion.div>

        {/* Staggered bubble rows */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-60px" }}
          variants={{
            hidden: {},
            visible: { transition: { staggerChildren: 0.03 } },
          }}
          className="where-we-go-rows"
        >
          {ROWS.map((row, ri) => {
            let idx = 0;
            for (let r = 0; r < ri; r++) idx += ROWS[r].length;
            return (
              <div key={ri} className={`bubble-row ${ri % 2 === 1 ? "bubble-row-offset" : ""}`}>
                {row.map((logo, ci) => (
                  <LogoBubble key={logo.file} logo={logo} index={idx + ci} />
                ))}
              </div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
