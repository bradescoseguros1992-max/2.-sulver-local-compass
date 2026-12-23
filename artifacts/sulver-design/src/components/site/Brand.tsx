import logoIcon from "@/assets/sulver-logo-icon.png.asset.json";
import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <img src={logoIcon.url} alt="" width={36} height={36} className="h-9 w-9 object-contain" />
      <span className="font-display text-base font-bold sm:text-lg">
        SULVER <span className="text-gradient">DESIGN</span>
      </span>
    </span>
  );
}

/** Large glassmorphism logo panel for the hero. */
export function HeroLogo() {
  return (
    <div className="relative mx-auto w-full max-w-sm">
      {/* rotating hex ring */}
      <div className="absolute -inset-6 rounded-[2.5rem] border border-dashed border-primary-glow/30 animate-spin-slow" />
      <div className="absolute -inset-10 rounded-full bg-primary/25 blur-3xl" />
      <div className="glass-strong relative flex flex-col items-center gap-5 rounded-[2rem] px-8 py-10">
        <img
          src={logoIcon.url}
          alt="Logo Sulver Design — esfera de hexágonos"
          width={192}
          height={192}
          className="h-36 w-36 object-contain drop-shadow-2xl animate-float-slow sm:h-44 sm:w-44"
        />
        <div className="text-center">
          <p className="font-display text-3xl font-extrabold tracking-[0.12em] sm:text-4xl">
            SULVER
          </p>
          <p className="font-display text-sm font-semibold tracking-[0.5em] text-gradient">
            DESIGN
          </p>
        </div>
      </div>
    </div>
  );
}
