import { LegalPage } from "@/components/legal/LegalPage";
import { APP_NAME } from "@/design/brand";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: `Villkor · ${APP_NAME}`,
};

export default function TermsPage() {
  return <LegalPage kind="terms" />;
}
