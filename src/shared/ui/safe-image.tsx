"use client";

import Image, { type ImageProps } from "next/image";
import { Utensils } from "lucide-react";
import { useState } from "react";
import { cn } from "@/shared/utils";

interface SafeImageProps extends Omit<ImageProps, "src"> {
  src: string;
  fallbackLabel?: string;
}

export function SafeImage({
  src,
  alt,
  className,
  fallbackLabel,
  ...rest
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn(
          "flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-sand via-coral-soft/60 to-sand p-4 text-center text-ink-muted",
          className
        )}
      >
        <Utensils className="h-7 w-7 text-coral-text/70" aria-hidden="true" />
        {fallbackLabel ? (
          <span className="text-xs font-medium text-ink-muted">
            {fallbackLabel}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      className={className}
      onError={() => setFailed(true)}
      {...rest}
    />
  );
}
