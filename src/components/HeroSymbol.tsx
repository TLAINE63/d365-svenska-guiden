/**
 * Symbolbild i en mörk inledning: ren dekoration som tonas in från höger. Visas bara på breda skärmar,
 * aldrig i utskrift, och sektionen runt den måste vara `relative overflow-hidden` med innehållet i ett `relative` lager.
 */
const HeroSymbol = ({ src, className = "" }: { src: string; className?: string }) => (
  <img src={src} alt="" aria-hidden="true" data-hero-symbol width={900} height={900} decoding="async"
    className={`pointer-events-none absolute inset-y-0 right-0 hidden h-full w-[38%] object-cover object-center mix-blend-screen opacity-90 xl:block print:hidden [mask-image:linear-gradient(to_right,transparent,black_42%)] ${className}`} />
);

export default HeroSymbol;
