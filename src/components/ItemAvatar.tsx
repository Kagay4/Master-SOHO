import React from "react";
import { getEmoji } from "../lib/emojiMap";

export function ItemAvatar({
  name,
  accent,
  size = "md",
  className = "",
}: {
  name: string;
  accent?: string;
  size?: "sm" | "md" | "lg" | "xl" | "full";
  className?: string;
}) {
  const sizeClasses = {
    sm: "w-8 h-8 text-lg rounded-md",
    md: "w-10 h-10 text-xl rounded-lg",
    lg: "w-14 h-14 text-3xl rounded-xl",
    xl: "w-24 h-24 text-5xl rounded-2xl",
    full: "w-full h-full text-6xl rounded-2xl",
  };

  const emoji = getEmoji(name);

  return (
    <div
      className={`flex shrink-0 items-center justify-center shadow-sm border border-black/5 ${sizeClasses[size]} ${className}`}
      style={{ backgroundColor: accent || "#FFE4D6" }}
    >
      <span>{emoji}</span>
    </div>
  );
}