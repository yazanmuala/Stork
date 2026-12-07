"use client";

import { useState } from "react";
import Image from "next/image";
import { ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function ProductImageGallery({
  images,
  alt,
  className,
}: {
  images: string[];
  alt: string;
  className?: string;
}) {
  const [index, setIndex] = useState(0);
  const current = images[index] ?? null;

  if (!current) {
    return (
      <div
        className={cn(
          "relative flex aspect-[4/3] items-center justify-center bg-slate-100 text-slate-300",
          className,
        )}
      >
        <ImageIcon className="h-10 w-10" />
      </div>
    );
  }

  return (
    <div className={cn("relative aspect-[4/3] bg-slate-100", className)}>
      <Image
        src={current}
        alt={alt}
        fill
        className="object-cover"
        sizes="(max-width: 640px) 100vw, 50vw"
      />
      {images.length > 1 ? (
        <>
          <div className="absolute inset-x-0 bottom-0 flex justify-center gap-1.5 bg-gradient-to-t from-black/40 to-transparent px-3 pb-3 pt-8">
            {images.map((url, i) => (
              <button
                key={url + i}
                type="button"
                aria-label={`Show image ${i + 1}`}
                onClick={() => setIndex(i)}
                className={cn(
                  "h-2 w-2 rounded-full transition-colors",
                  i === index ? "bg-white" : "bg-white/50 hover:bg-white/80",
                )}
              />
            ))}
          </div>
          <button
            type="button"
            aria-label="Previous image"
            className="absolute inset-y-0 left-0 w-1/3"
            onClick={() =>
              setIndex((prev) => (prev - 1 + images.length) % images.length)
            }
          />
          <button
            type="button"
            aria-label="Next image"
            className="absolute inset-y-0 right-0 w-1/3"
            onClick={() => setIndex((prev) => (prev + 1) % images.length)}
          />
        </>
      ) : null}
    </div>
  );
}
