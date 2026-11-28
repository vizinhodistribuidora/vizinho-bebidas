import { useState } from "react";

/**
 * Renders a product image with an elegant Off-White placeholder when
 * `image_url` is missing or fails to load. Never shows a broken-image icon.
 */
export function ProductImage({
  src,
  alt,
  className = "",
  imgClassName = "",
  rounded = "rounded-[8px]",
}: {
  src: string | null | undefined;
  alt: string;
  className?: string;
  imgClassName?: string;
  rounded?: string;
}) {
  const [failed, setFailed] = useState(false);
  const showPlaceholder = !src || failed;

  if (showPlaceholder) {
    return (
      <div
        className={`flex items-center justify-center border border-[#E5E3DD] bg-[#F6F5F2] ${rounded} ${className}`}
        role="img"
        aria-label={alt}
      >
        <BottlePlaceholder />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`object-cover ${rounded} ${imgClassName} ${className}`}
    />
  );
}

function BottlePlaceholder() {
  return (
    <svg
      className="size-14"
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Bottle silhouette */}
      <path
        d="M20 6h8v6l3 5v22a3 3 0 0 1-3 3H20a3 3 0 0 1-3-3V17l3-5V6Z"
        stroke="#1F2126"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M20 6h8" stroke="#1F2126" strokeWidth="2" strokeLinecap="round" />
      <path d="M17 22h14" stroke="#F2B63D" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M17 30h14" stroke="#F2B63D" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}