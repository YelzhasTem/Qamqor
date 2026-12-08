import Image, { type StaticImageData } from "next/image";
import { cn } from "@/lib/utils";

/** A real product screenshot in a plain phone frame (style D: ink, no gloss, no stock art). */
export function PhoneFrame({ src, alt, className, priority }: { src: StaticImageData; alt: string; className?: string; priority?: boolean }) {
  return (
    <div className={cn("mx-auto w-full max-w-[260px] rounded-[2.25rem] bg-ink p-2.5 shadow-[0_24px_48px_-24px_rgba(17,20,24,0.45)]", className)}>
      <div className="overflow-hidden rounded-[1.75rem] bg-page">
        <Image src={src} alt={alt} sizes="(min-width: 1024px) 260px, 70vw" className="block h-auto w-full" priority={priority} placeholder="blur" />
      </div>
    </div>
  );
}
