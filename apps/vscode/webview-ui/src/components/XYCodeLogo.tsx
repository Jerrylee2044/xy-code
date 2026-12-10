import { useExtensionImageUrl } from "./hooks/useExtensionImageUrl";

export function XYCodeLogo({ className }: { className?: string }) {
  const logoUrl = useExtensionImageUrl("xycode-logo.png");

  if (!logoUrl) {
    return null;
  }

  return <img src={logoUrl} alt="KIMI" className={className} aria-label="KIMI" />;
}
