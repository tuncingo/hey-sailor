export function BoatArt({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 90 90" aria-hidden>
      <path d="M44 6v56H14z" fill="#fff" /><path d="M49 18v44h27z" fill="#ff6b5b" />
      <path d="M8 66h74l-10 14H18z" fill="#fff" /><rect x="43" y="4" width="2.5" height="62" fill="#c5d8ea" />
    </svg>
  );
}
export function Waves({ fill = '#eef5fb' }: { fill?: string }) {
  return (
    <svg className="waves" viewBox="0 0 800 54" preserveAspectRatio="none" aria-hidden>
      <path d="M0 24c50-22 100-22 150 0s100 22 150 0 100-22 150 0 100 22 150 0 100-22 150 0 50 11 50 11v19H0z" fill={fill} />
    </svg>
  );
}
export default function Logo() {
  return (
    <span className="brand">
      <svg width="30" height="30" viewBox="0 0 90 90" aria-hidden><rect width="90" height="90" rx="22" fill="#0b2545" /><path d="M44 14v44H20z" fill="#fff" /><path d="M48 24v34h22z" fill="#ff6b5b" /><path d="M14 62h62l-8 12H22z" fill="#fff" /></svg>
      Hey Sailor
    </span>
  );
}
