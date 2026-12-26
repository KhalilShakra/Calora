"use client";

import { APP_NAME } from "@/design/brand";
import { useT } from "@/lib/i18n";
import { useLang } from "@/store/useLang";
import Link from "next/link";

const PRIVACY = {
  en: [
    `${APP_NAME} stores your food log, weight, goals, and settings on this device in the browser database. Nothing is sold.`,
    "If you add cloud keys and sign in, the same records sync to your account so another device can restore them. Without those keys, the app stays local.",
    "Barcode lookup and food search send the code or search words to Open Food Facts. A meal photo is sent to the photo analysis endpoint on this site. Without an AI key, that endpoint returns a demo estimate and does not call an outside vision model.",
    "You can erase local data from Settings. Clearing the browser also removes the local log.",
  ],
  sv: [
    `${APP_NAME} sparar matlogg, vikt, mål och inställningar på den här enheten i webbläsarens databas. Inget säljs.`,
    "Om molnnycklar läggs till och du loggar in synkas samma poster till ditt konto så en annan enhet kan återställa dem. Utan nycklar stannar appen lokalt.",
    "Streckkod och matsök skickar koden eller sökorden till Open Food Facts. Ett måltidsfoto skickas till sajtens analyspunkt. Utan AI-nyckel returnerar den ett demoestimat och anropar ingen extern bildmodell.",
    "Du kan radera lokal data under Inställningar. Om du rensar webbläsaren försvinner också den lokala loggen.",
  ],
};

const TERMS = {
  en: [
    `${APP_NAME} is a personal food diary. Calorie targets, BMI, and coach tips are estimates, not medical advice.`,
    "You are responsible for the numbers you log. Barcode data comes from Open Food Facts and can be incomplete. Photo estimates can be wrong, especially in demo mode.",
    "The app is provided as-is for everyday tracking. Do not use it as a substitute for care from a clinician, especially if you are pregnant, under 18, or managing a medical condition.",
    "Points and XP are in-app progress markers. They have no cash value.",
  ],
  sv: [
    `${APP_NAME} är en personlig matdagbok. Kalorimål, BMI och coachtips är uppskattningar, inte medicinsk rådgivning.`,
    "Du ansvarar för siffrorna du loggar. Streckkodsdata kommer från Open Food Facts och kan vara ofullständig. Fotoestimat kan bli fel, särskilt i demoläge.",
    "Appen ges i befintligt skick för vardaglig loggning. Använd den inte i stället för vård, särskilt om du är gravid, under 18 eller hanterar ett medicinskt tillstånd.",
    "Poäng och XP är framsteg i appen. De har inget kontantvärde.",
  ],
};

export function LegalPage({ kind }: { kind: "privacy" | "terms" }) {
  const t = useT();
  const lang = useLang((s) => s.lang);
  const paragraphs = kind === "privacy" ? PRIVACY[lang] : TERMS[lang];

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col px-5 py-8">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ff-primary">{APP_NAME}</p>
      <h1 className="mt-2 font-display text-3xl font-semibold">
        {kind === "privacy" ? t("legal.privacyTitle") : t("legal.termsTitle")}
      </h1>
      <p className="mt-1 text-sm text-ff-dim">{t("legal.updated")}</p>
      <div className="mt-6 space-y-4 text-sm leading-relaxed text-ff-text">
        {paragraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
      <div className="mt-8 flex flex-wrap gap-4 text-sm font-semibold">
        <Link href="/welcome" className="text-ff-primary">
          {t("legal.back")}
        </Link>
        <Link href={kind === "privacy" ? "/terms" : "/privacy"} className="text-ff-primary">
          {kind === "privacy" ? t("legal.termsTitle") : t("legal.privacyTitle")}
        </Link>
      </div>
    </div>
  );
}
