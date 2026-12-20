"use client";

import * as React from "react";

const formatCharacter = (char: string) => (char === " " ? "\u00A0" : char);

type RollingTextProps = Omit<React.ComponentProps<"span">, "children"> & {
  transition?: {
    duration?: number;
    delay?: number;
    ease?: string;
  };
  text: string;
  animate: boolean;
};

function RollingText({
  transition = { duration: 0.25, delay: 0.03, ease: "ease-out" },
  text,
  animate,
  className = "",
  ...props
}: RollingTextProps) {
  const characters = React.useMemo(() => text.split(""), [text]);
  const durationSec = transition?.duration ?? 0.25;
  const delayPerLetter = transition?.delay ?? 0.03;

  return (
    <span
      data-slot="rolling-text"
      className={`inline-flex ${className}`.trim()}
      {...props}
    >
      {characters.map((char, idx) => {
        const delayMs = Math.round(idx * delayPerLetter * 1000);
        const transitionStyle = animate
          ? `transform ${durationSec}s cubic-bezier(0.25, 0.46, 0.45, 0.94) ${delayMs}ms`
          : "none";

        return (
          <span
            aria-hidden="true"
            key={idx}
            className="relative inline-block overflow-hidden align-top leading-[1.2]"
          >
            <span
              className="inline-block"
              style={{
                transform: animate ? "translateY(-100%)" : "translateY(0%)",
                transition: transitionStyle,
              }}
            >
              {formatCharacter(char)}
            </span>
            <span
              className="absolute left-0 top-0 inline-block"
              style={{
                transform: animate ? "translateY(0%)" : "translateY(100%)",
                transition: transitionStyle,
              }}
            >
              {formatCharacter(char)}
            </span>
          </span>
        );
      })}
      <span className="sr-only">{text}</span>
    </span>
  );
}

export { RollingText, type RollingTextProps };
export default RollingText;
