interface BookCallButtonProps {
  annualSavings?: string; // e.g., "$23,858/yr"
}

export function BookCallButton({ annualSavings }: BookCallButtonProps) {
  const href = annualSavings
    ? `https://cal.id/snehashis?notes=${encodeURIComponent(
        `TokenTrim audit — Estimated savings: ${annualSavings}`
      )}`
    : "https://cal.id/snehashis";

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-block border-[1.5px] border-[var(--ink)] bg-[var(--ink)] px-5 py-2.5 font-[family-name:var(--font-jetbrains-mono)] text-xs uppercase tracking-wider text-[var(--paper)] transition-colors hover:border-[var(--signal)] hover:bg-[var(--signal)]"
    >
      Book an architecture call →
    </a>
  );
}