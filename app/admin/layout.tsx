import type { ReactNode } from "react";
import "./panel.css";

export const metadata = {
  title: "Team sign in",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return children;
}
