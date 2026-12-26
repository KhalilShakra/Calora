"use client";

import { useT } from "@/lib/i18n";
import Link from "next/link";

export function NotFoundView() {
  const t = useT();
  return (
    <div className="space-y-3 py-10 text-center">
      <h1 className="font-display text-2xl font-semibold">{t("notFound.title")}</h1>
      <p className="text-sm text-ff-dim">{t("notFound.body")}</p>
      <Link
        href="/"
        className="inline-flex min-h-11 items-center justify-center rounded-full bg-ff-primary px-5 text-sm font-semibold text-[var(--ff-on-primary)]"
      >
        {t("notFound.home")}
      </Link>
    </div>
  );
}
