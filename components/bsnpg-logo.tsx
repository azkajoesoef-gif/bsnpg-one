"use client";

import Image from "next/image";

type BSNPGLogoProps = {
  size?: number;
  className?: string;
  priority?: boolean;
  alt?: string;
};

/** Official BSNPG emblem. The source artwork is displayed without redesign. */
export function BSNPGLogo({
  size = 44,
  className = "",
  priority = false,
  alt = "Lambang Badan Saksi Nasional Partai Golkar",
}: BSNPGLogoProps) {
  return (
    <Image
      src="/bsnpg-dki-jakarta.webp"
      alt={alt}
      width={size}
      height={size}
      priority={priority}
      className={`block shrink-0 object-contain ${className}`}
    />
  );
}
