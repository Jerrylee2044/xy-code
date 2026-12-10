import { useExtensionImageUrl } from "./hooks/useExtensionImageUrl";

export function XYCodeLogo({ className }: { className?: string }) {
  const logoUrl = useExtensionImageUrl("xy-code-logo.png");

  if (!logoUrl) {
    return null;
  }

  return <img src={logoUrl} alt="XY Code" className={className} aria-label="XY Code" />;
}
