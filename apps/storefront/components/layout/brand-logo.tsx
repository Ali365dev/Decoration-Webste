/* The store's name as text, until there is a Dec Walls logo file. Takes the colour of the text around it. */
export function BrandLogo({ className = "" }: { className?: string }) {
  return (
    <span className={`whitespace-nowrap font-sans font-semibold leading-none tracking-[-0.035em] ${className}`}>
      Dec Walls
    </span>
  );
}
