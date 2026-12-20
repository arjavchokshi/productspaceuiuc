"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import ScrollStack, { ScrollStackItem } from "./ScrollStack";
import RollingText from "@/components/RollingText";

const CARDS = [
  {
    eyebrow: "How You Join",
    title: "Product Space Fellowship",
    linkLabel: "Fellowship",
    href: "/fellowship",
    description:
      "Learn product fundamentals, ship a 6-week client project, and build your skills through interview prep and mentorship.",
    image: "/logos/fellowship.jpeg",
    bg: "bg-violet-50",
  },
  {
    eyebrow: "Active Members",
    title: "Client Projects",
    linkLabel: "Projects",
    href: "/projects",
    description:
      "After the Fellowship, move on to 12-week client engagements, partnering with startups and tech companies to ship real product work.",
    image: "/logos/projects.JPG",
    bg: "bg-blue-50",
  },
  {
    eyebrow: "Open to Anyone",
    title: "Hackathon",
    linkLabel: "Hackathon",
    href: "https://productspacehackathon.com",
    external: true,
    description:
      "No membership required. Team up across product, design, and engineering for 48 hours of building and pitching to industry judges.",
    image: "/logos/hackathon.png",
    bg: "bg-amber-50",
  },
];

const BG_COLORS: Record<string, string> = {
  "bg-violet-50": "#f5f3ff",
  "bg-blue-50": "#eff6ff",
  "bg-amber-50": "#fffbeb",
};

function CardContent({ card }: { card: (typeof CARDS)[number] }) {
  const [hovered, setHovered] = useState(false);

  return (
    <Link
      href={card.href}
      {...(card.external
        ? { target: "_blank", rel: "noopener noreferrer" }
        : {})}
      className={`block ${card.bg} overflow-hidden shadow-[0_8px_30px_rgba(0,0,0,0.12)] hover:shadow-[0_12px_40px_rgba(0,0,0,0.16)] transition-shadow duration-300 border border-black/5 rounded-3xl`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 md:h-[22rem]">
        <div className="p-6 md:p-10 flex flex-col justify-center">
          <span className="text-xs font-bold uppercase tracking-wider text-violet-700 mb-2">
            {card.eyebrow}
          </span>
          <h3 className="text-2xl md:text-3xl font-bold tracking-tight text-black mb-3">
            {card.title}
          </h3>
          <p className="text-base md:text-lg text-black/70 leading-relaxed">
            {card.description}
          </p>
          <span className="mt-4 inline-block text-violet-700 underline underline-offset-2 font-medium hover:text-violet-800 transition-colors">
            <RollingText
              text={`Explore ${card.linkLabel} →`}
              animate={hovered}
              transition={{ duration: 0.12, delay: 0.02, ease: "easeOut" }}
              className="inline-block"
            />
          </span>
        </div>
        <div className="relative h-52 md:h-auto md:min-h-0">
          <Image
            src={card.image}
            alt={card.title}
            fill
            sizes="(max-width: 768px) 100vw, 512px"
            decoding="async"
            className="object-cover grayscale"
          />
          {/* Gradient blur fade from bottom */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `linear-gradient(to top, ${BG_COLORS[card.bg]} 0%, transparent 60%)`,
            }}
          />
        </div>
      </div>
    </Link>
  );
}

export default function WhatDoWeDoSection() {
  return (
    <section
      id="what-we-do"
      className="relative w-full bg-[#e5e3e0] pt-8 md:pt-12 pb-8"
    >
      <div className="max-w-5xl mx-auto px-6 md:px-10">
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-50px" }}
          transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
          className="text-3xl md:text-4xl lg:text-5xl font-bold tracking-tight text-black text-center mb-4"
        >
          What We Do
        </motion.h2>
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-50px" }}
          transition={{
            duration: 0.5,
            delay: 0.1,
            ease: [0.25, 0.46, 0.45, 0.94],
          }}
          className="text-base md:text-lg text-black/70 leading-relaxed text-center max-w-2xl mx-auto mb-12 md:mb-16"
        >
          Join the organization through our Fellowship, or jump into our open
          Hackathon.
        </motion.p>

        <ScrollStack stickyTopVh={15}>
          {CARDS.map((card) => (
            <ScrollStackItem key={card.title}>
              <CardContent card={card} />
            </ScrollStackItem>
          ))}
        </ScrollStack>
      </div>
    </section>
  );
}
