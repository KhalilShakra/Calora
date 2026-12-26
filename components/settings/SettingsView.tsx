"use client";

import { APP_NAME } from "@/design/brand";
import { resetLocalData, setTheme, updateDisplayName, updatePlan } from "@/lib/actions";
import { signOut } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { ACTIVITY_KEY, GOAL_KEY, useT } from "@/lib/i18n";
import { useLang } from "@/store/useLang";
import { isCloudEnabled } from "@/lib/supabase/client";
import { cmToFtIn, formatHeight, formatWeight, ftInToCm, weightInputToKg, weightInputValue } from "@/lib/units";
import { NumberField } from "@/components/ui/NumberField";
import { Button, Card, Field, Input, Segmented, Select } from "@/components/ui";
import { useActiveGoal } from "@/hooks/useActiveGoal";
import { useAuth, useUserId } from "@/store/useAuth";
import { useUi } from "@/store/useUi";
import type { ActivityLevel, GoalType, UnitSystem } from "@/types";
import { useLiveQuery } from "dexie-react-hooks";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const GOALS: GoalType[] = ["lose", "gain", "maintain", "recomp"];
const ACTIVITIES: ActivityLevel[] = ["sedentary", "light", "moderate", "active", "very_active"];

export function SettingsView() {
  const router = useRouter();
  const userId = useUserId();
  const email = useAuth((s) => s.email);
  const signedIn = useAuth((s) => s.signedIn);
  const cloud = isCloudEnabled();
  const showToast = useUi((s) => s.showToast);
  const t = useT();
  const lang = useLang((s) => s.lang);
  const setLang = useLang((s) => s.setLang);
  const profile = useLiveQuery(() => db.profiles.get(userId), [userId]);
  const goal = useActiveGoal();
  const [name, setName] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [savingName, setSavingName] = useState(false);
  const [goalType, setGoalType] = useState<GoalType>("maintain");
  const [activity, setActivity] = useState<ActivityLevel>("moderate");
  const [units, setUnits] = useState<UnitSystem>("metric");
  const [weight, setWeight] = useState(70);
  const [target, setTarget] = useState(70);
  const [heightCm, setHeightCm] = useState(170);
  const [heightFt, setHeightFt] = useState(5);
  const [heightIn, setHeightIn] = useState(7);
  const [planError, setPlanError] = useState<string | null>(null);
  const [savingPlan, setSavingPlan] = useState(false);

  useEffect(() => {
    if (profile?.displayName) setName(profile.displayName);
  }, [profile?.displayName]);

  useEffect(() => {
    if (!profile || !goal) return;
    setGoalType(goal.goalType);
    setActivity(profile.activityLevel);
    setUnits(profile.units);
    setWeight(weightInputValue(profile.currentWeightKg, profile.units));
    setTarget(weightInputValue(goal.targetWeightKg, profile.units));
    setHeightCm(profile.heightCm);
    const imperial = cmToFtIn(profile.heightCm);
    setHeightFt(imperial.ft);
    setHeightIn(imperial.inch);
  }, [profile, goal]);

  async function saveName() {
    const next = name.trim();
    if (!next) {
      setNameError(t("settings.errName"));
      return;
    }
    setSavingName(true);
    setNameError(null);
    try {
      await updateDisplayName(next);
      showToast(t("settings.toastName"));
    } finally {
      setSavingName(false);
    }
  }

  async function savePlan() {
    const nextHeight = units === "imperial" ? ftInToCm(heightFt, heightIn) : heightCm;
    const nextWeight = weightInputToKg(weight, units);
    const nextTarget = weightInputToKg(target, units);
    if (!(nextHeight > 0) || !(nextWeight > 0) || !(nextTarget > 0)) {
      setPlanError(t("settings.errPlan"));
      return;
    }
    setSavingPlan(true);
    setPlanError(null);
    try {
      await updatePlan({
        goalType,
        activityLevel: activity,
        heightCm: nextHeight,
        currentWeightKg: nextWeight,
        targetWeightKg: nextTarget,
        units,
      });
      showToast(t("settings.toastPlan"));
    } catch (error) {
      setPlanError(error instanceof Error ? error.message : t("settings.errPlan"));
    } finally {
      setSavingPlan(false);
    }
  }

  return (
    <div className="space-y-4">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ff-primary">{APP_NAME}</p>
        <h1 className="font-display text-2xl font-semibold">{t("settings.title")}</h1>
        <p className="text-sm text-ff-dim">{t("settings.subtitle")}</p>
      </header>

      <Card className="space-y-3">
        <p className="font-semibold">{t("settings.account")}</p>
        {signedIn ? (
          <>
            <p className="text-sm">{email ?? t("profile.signedIn")}</p>
            <Button
              variant="ghost"
              className="w-full"
              onClick={async () => {
                await signOut();
                router.replace("/login");
              }}
            >
              {t("settings.signOut")}
            </Button>
          </>
        ) : (
          <>
            <p className="text-sm text-ff-dim">
              {cloud ? t("settings.signedOut") : t("settings.cloudOff", { app: APP_NAME })}
            </p>
            <Button className="w-full" onClick={() => router.push("/signup")}>
              {t("settings.create")}
            </Button>
            <Button variant="ghost" className="w-full" onClick={() => router.push("/login")}>
              {t("settings.signIn")}
            </Button>
          </>
        )}
      </Card>

      <Card className="space-y-3">
        <p className="font-semibold">{t("settings.profile")}</p>
        <Field label={t("settings.displayName")}>
          <Input
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setNameError(null);
            }}
          />
        </Field>
        {nameError && <p className="text-xs font-medium text-ff-danger">{nameError}</p>}
        <Button variant="soft" className="w-full" disabled={savingName || !profile} onClick={() => void saveName()}>
          {savingName ? t("settings.saving") : t("settings.saveName")}
        </Button>
      </Card>

      <Card className="space-y-3">
        <p className="font-semibold">{t("settings.plan")}</p>
        <p className="text-sm text-ff-dim">
          {goal ? t("settings.goalLine", { goal: t(GOAL_KEY[goal.goalType]), kcal: goal.calorieTarget }) : "—"}
          {profile ? ` · ${formatWeight(profile.currentWeightKg, profile.units)} · ${formatHeight(profile.heightCm, profile.units)}` : ""}
        </p>
        <Field label={t("settings.goal")}>
          <Select value={goalType} onChange={(e) => setGoalType(e.target.value as GoalType)}>
            {GOALS.map((value) => (
              <option key={value} value={value}>
                {t(GOAL_KEY[value])}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t("settings.training")}>
          <Select value={activity} onChange={(e) => setActivity(e.target.value as ActivityLevel)}>
            {ACTIVITIES.map((value) => (
              <option key={value} value={value}>
                {t(ACTIVITY_KEY[value])}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t("settings.units")}>
          <Segmented
            value={units}
            onChange={(next) => {
              if (next === units) return;
              const kg = weightInputToKg(weight, units);
              const targetKg = weightInputToKg(target, units);
              setUnits(next);
              setWeight(weightInputValue(kg, next));
              setTarget(weightInputValue(targetKg, next));
              if (next === "imperial") {
                const imperial = cmToFtIn(heightCm);
                setHeightFt(imperial.ft);
                setHeightIn(imperial.inch);
              } else {
                setHeightCm(ftInToCm(heightFt, heightIn));
              }
            }}
            options={[
              { value: "metric", label: t("settings.metric") },
              { value: "imperial", label: t("settings.imperial") },
            ]}
          />
        </Field>
        <Field label={`${t("settings.weight")} (${units === "imperial" ? "lb" : "kg"})`}>
          <NumberField value={weight} onValueChange={setWeight} />
        </Field>
        <Field label={`${t("settings.targetWeight")} (${units === "imperial" ? "lb" : "kg"})`}>
          <NumberField value={target} onValueChange={setTarget} />
        </Field>
        {units === "imperial" ? (
          <div className="grid grid-cols-2 gap-2">
            <Field label={t("settings.heightFt")}>
              <NumberField value={heightFt} onValueChange={setHeightFt} allowDecimal={false} />
            </Field>
            <Field label={t("settings.heightIn")}>
              <NumberField value={heightIn} onValueChange={setHeightIn} allowDecimal={false} />
            </Field>
          </div>
        ) : (
          <Field label={`${t("settings.height")} (cm)`}>
            <NumberField value={heightCm} onValueChange={setHeightCm} />
          </Field>
        )}
        {planError && <p className="text-xs font-medium text-ff-danger">{planError}</p>}
        <Button className="w-full" disabled={savingPlan || !profile || !goal} onClick={() => void savePlan()}>
          {savingPlan ? t("settings.saving") : t("settings.savePlan")}
        </Button>
      </Card>

      <Card className="space-y-3">
        <p className="font-semibold">{t("settings.theme")}</p>
        <Segmented
          value={profile?.themeId ?? "dark"}
          onChange={(theme) => void setTheme(theme)}
          options={[
            { value: "dark", label: t("settings.night") },
            { value: "light", label: t("settings.light") },
          ]}
        />
      </Card>

      <Card className="space-y-3">
        <p className="font-semibold">{t("settings.language")}</p>
        <Segmented
          value={lang}
          onChange={setLang}
          options={[
            { value: "en", label: "English" },
            { value: "sv", label: "Svenska" },
          ]}
        />
      </Card>

      <Link
        href="/tips"
        className="flex min-h-11 items-center justify-center rounded-full bg-ff-muted text-sm font-semibold"
      >
        {t("settings.tips")}
      </Link>

      <div className="flex justify-center gap-4 text-sm">
        <Link href="/privacy" className="font-semibold text-ff-primary">
          {t("settings.privacy")}
        </Link>
        <Link href="/terms" className="font-semibold text-ff-primary">
          {t("settings.terms")}
        </Link>
      </div>

      <Button
        variant="danger"
        className="w-full"
        onClick={async () => {
          if (
            !confirm(t("settings.resetConfirm", { app: APP_NAME }))
          ) {
            return;
          }
          await resetLocalData();
          router.replace("/onboarding");
        }}
      >
        {t("settings.reset")}
      </Button>
    </div>
  );
}
