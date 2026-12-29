"use client";
import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

/** A button that cannot be tapped twice while the page is working. */
export function Submit({ children, className = "", ...rest }: { children: ReactNode; className?: string; name?: string; value?: string; disabled?: boolean }) {
  const { pending } = useFormStatus();
  return <button {...rest} className={`btn ${className}`} disabled={pending || rest.disabled}>{children}</button>;
}
