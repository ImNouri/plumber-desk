import { Suspense } from "react";

export const instant = false;

export default function LeadLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <Suspense fallback={null}>{children}</Suspense>;
}
