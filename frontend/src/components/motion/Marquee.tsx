/** Kayan altın şerit (yalnız CSS). İçerik iki kez basılır; ikinci kopya ekran okuyucudan gizlidir. */
export function Marquee({ items }: { items: string[] }) {
  const row = (hidden: boolean) => (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {items.map((t) => (
        <li key={t} className="flex items-center whitespace-nowrap">
          <span className="display px-6 text-2xl italic md:px-10 md:text-[2rem]">{t}</span>
          <span className="h-2 w-2 rotate-45 bg-current opacity-60" aria-hidden="true" />
        </li>
      ))}
    </ul>
  );
  return (
    <div className="marquee tone-gold overflow-hidden py-4 md:py-5">
      <div className="marquee-track flex w-max">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
