import { BRAND } from "../config";

/**
 * The brand mark (the project icon: the ¡Vendió! face on a dark tile, the same file as the favicon, L35 T31) and the wordmark with "Gold"
 * in lime. With a label (the header) it is the link home; without one (the legal pages wrap it in their own link) it is just the mark.
 */
export function Logo({ label }: { label?: string } = {}) {
  const inner = (
    <>
      <img className="logo-mark" src="/favicon.svg" width={40} height={40} alt="" />
      <span className="logo-word">Chat<span className="logo-gold">Gold</span>GPT</span>
      <span className="sr-only">{BRAND}</span>
    </>
  );
  if (label === undefined) return <span className="logo">{inner}</span>;
  return (
    <a className="logo" href="/" aria-label={label}>
      {inner}
    </a>
  );
}
