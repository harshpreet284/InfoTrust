export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-border bg-card px-4 py-4 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-1 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p>&copy; {currentYear} InfoTrust — Credibility Assessment Platform</p>
        <p>Evidence-based hybrid credibility assessment</p>
      </div>
    </footer>
  );
}
