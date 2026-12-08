import Link from "next/link";
import React from "react";

interface BrandLogoProps {
  href?: string;
  size?: "sm" | "md" | "lg";
  showText?: boolean;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  href = "/",
  size = "md",
  showText = true,
  className = "",
}) => {
  const iconDimensions =
    size === "sm"
      ? "h-8 w-8"
      : size === "lg"
      ? "h-11 w-11"
      : "h-9 w-9";

  const textClasses =
    size === "sm"
      ? "text-lg"
      : size === "lg"
      ? "text-2xl"
      : "text-xl";

  const content = (
    <span className={`inline-flex items-center gap-2.5 select-none shrink-0 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo-icon.svg"
        alt="NdụLinka"
        className={`${iconDimensions} block shrink-0`}
      />
      {showText && (
        <span className={`${textClasses} font-extrabold tracking-tight leading-none flex items-baseline`}>
          <span className="text-white">Ndụ</span>
          <span className="text-emerald-400">Linka</span>
        </span>
      )}
    </span>
  );

  if (href) {
    return (
      <Link href={href} className="inline-flex items-center shrink-0 focus:outline-none">
        {content}
      </Link>
    );
  }

  return content;
};

export default BrandLogo;
