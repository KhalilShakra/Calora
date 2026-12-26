import { computeBmiResult, type BmiCategory } from "@/lib/bmi";
import type { Lang } from "@/store/useLang";
import type { GoalType, MealType } from "@/types";

export type TipTone = "coach" | "alert" | "win";

export interface Tip {
  id: string;
  title: string;
  body: string;
  actionLabel?: string;
  href?: string;
  meal?: MealType;
  tone: TipTone;
  category: "protein" | "calories" | "water" | "habit" | "bmi" | "goal";
}

export interface TipContext {
  date: string;
  hour: number;
  goalType: GoalType;
  calorieTarget: number;
  proteinTarget: number;
  carbsTarget: number;
  fatTarget: number;
  waterTargetMl: number;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  waterMl: number;
  mealsLogged: number;
  streak: number;
  weightKg: number;
  heightCm: number;
  loggedMeals: MealType[];
}

function ratio(actual: number, target: number): number {
  if (target <= 0) return 0;
  return actual / target;
}

function rotate<T>(items: T[], seed: string): T {
  const sum = [...seed].reduce((n, ch) => n + ch.charCodeAt(0), 0);
  return items[sum % items.length];
}

export function suggestedMealFromHour(hour: number): MealType {
  if (hour < 10) return "breakfast";
  if (hour < 15) return "lunch";
  if (hour < 21) return "dinner";
  return "snack";
}

const MEAL_NAME: Record<Lang, Record<MealType, string>> = {
  en: { breakfast: "breakfast", lunch: "lunch", dinner: "dinner", snack: "snack" },
  sv: { breakfast: "frukost", lunch: "lunch", dinner: "middag", snack: "mellanmål" },
};

const GOAL_NAME: Record<Lang, Record<GoalType, string>> = {
  en: { lose: "Cut", gain: "Bulk", maintain: "Maintain", recomp: "Recomp" },
  sv: { lose: "Deff", gain: "Bulk", maintain: "Behålla", recomp: "Rekomp" },
};

export function pickTips(ctx: TipContext, lang: Lang = "en"): Tip[] {
  const tips: Tip[] = [];
  const nextMeal = suggestedMealFromHour(ctx.hour);
  const meal = MEAL_NAME[lang][nextMeal];
  const calR = ratio(ctx.calories, ctx.calorieTarget);
  const proR = ratio(ctx.proteinG, ctx.proteinTarget);
  const waterR = ratio(ctx.waterMl, ctx.waterTargetMl);
  const proteinLeft = Math.max(0, Math.round(ctx.proteinTarget - ctx.proteinG));
  const kcalLeft = Math.round(ctx.calorieTarget - ctx.calories);
  const waterLeft = Math.max(0, ctx.waterTargetMl - ctx.waterMl);
  const bmi = computeBmiResult(ctx.weightKg, ctx.heightCm);
  const sv = lang === "sv";

  if (ctx.mealsLogged === 0) {
    tips.push({
      id: "log-first",
      title: ctx.hour >= 14
        ? sv
          ? "Dagen går — logga maten"
          : "The day is moving — log fuel"
        : sv
          ? "Börja dagen"
          : "Start the forge",
      body:
        ctx.hour >= 14
          ? sv
            ? "Inget är loggat än. En grov logg slår en perfekt lucka. Fota tallriken eller snabblägg på under 20 sekunder."
            : "Nothing is logged yet. A rough log beats a perfect skip. Snap a plate or quick-add in under 20 seconds."
          : sv
            ? `Logga ${meal} först. Vanan slår en perfekt uppskattning.`
            : `Log ${nextMeal} first. Consistency beats a perfect estimate.`,
      actionLabel: sv ? `Logga ${meal}` : `Log ${nextMeal}`,
      href: "/log",
      meal: nextMeal,
      tone: ctx.hour >= 16 ? "alert" : "coach",
      category: "habit",
    });
  }

  if (ctx.mealsLogged > 0 && !ctx.loggedMeals.includes(nextMeal) && ctx.hour >= 11) {
    tips.push({
      id: "next-meal",
      title: sv ? `${capitalize(meal)} är fortfarande tom` : `${capitalize(nextMeal)} is still empty`,
      body: sv
        ? "Håll dagboken ärlig. Även rester eller en shake räknas."
        : "Keep the diary honest. Even leftovers or a shake count.",
      actionLabel: sv ? `Lägg till ${meal}` : `Add ${nextMeal}`,
      href: "/log",
      meal: nextMeal,
      tone: "coach",
      category: "habit",
    });
  }

  if (proR < 0.55 && calR >= 0.55 && proteinLeft > 15) {
    tips.push({
      id: "protein-behind",
      title: sv ? `${proteinLeft} g protein kvar` : `${proteinLeft}g protein still open`,
      body:
        ctx.goalType === "gain" || ctx.goalType === "recomp"
          ? sv
            ? "Kalorierna fylls snabbare än proteinet. Lägg till kyckling, grekisk yoghurt, ägg eller en whey-shake innan nästa kolhydratrika tallrik."
            : "Calories are filling up faster than protein. Add chicken, Greek yogurt, eggs, or a whey shake before another carb-heavy plate."
          : sv
            ? "På deff skyddar protein musklerna. Byt nästa mellanmål mot magert protein i stället för mer bröd eller sött."
            : "On a cut, protein protects muscle. Swap the next snack for a lean protein instead of extra bread or sweets.",
      actionLabel: sv ? "Snabblägg protein" : "Quick-add protein",
      href: "/log",
      tone: "alert",
      category: "protein",
    });
  } else if (proR < 0.35 && ctx.hour >= 13) {
    tips.push({
      id: "protein-early",
      title: sv ? "Ta proteinet tidigt" : "Front-load protein",
      body: sv
        ? `Du är på ${Math.round(ctx.proteinG)} g av ${ctx.proteinTarget} g. Sikta på 30–40 g vid nästa måltid så du inte jagar det på kvällen.`
        : `You are at ${Math.round(ctx.proteinG)}g of ${ctx.proteinTarget}g. Aim for 30–40g at the next meal so you are not chasing it at night.`,
      actionLabel: sv ? "Logga protein" : "Log protein",
      href: "/log",
      tone: "coach",
      category: "protein",
    });
  }

  if (calR > 1.12) {
    tips.push({
      id: "over-target",
      title: sv ? `${Math.abs(kcalLeft)} kcal över målet` : `${Math.abs(kcalLeft)} kcal over target`,
      body:
        ctx.goalType === "lose"
          ? sv
            ? "En dag över målet knäcker inte en deff. Gör nästa måltid voluminös: grönsaker, magert protein och vatten. Svält inte ikapp — gå tillbaka till målet i morgon."
            : "One overage does not break a cut. Make the next meal high-volume: vegetables, lean protein, and water. Skip the 'make-up starve' — just return to target tomorrow."
          : sv
            ? "Du ligger över planen. Om det var ett träningspass är det okej. Annars, håll middagen lättare och gå 10 minuter."
            : "You are above the plan. If this was a training day, you are fine. If not, keep dinner lighter and walk 10 minutes.",
      tone: "alert",
      category: "calories",
    });
  } else if (kcalLeft > 350 && ctx.hour >= 18 && ctx.goalType === "gain") {
    tips.push({
      id: "bulk-behind",
      title: sv ? `${kcalLeft} kcal kvar att växa på` : `${kcalLeft} kcal left to grow`,
      body: sv
        ? "Bulk misslyckas av för lite mat, inte av för noggrann logg. Lägg till ris, olivolja, standardmjölk eller en banan-havreshake före läggdags."
        : "Bulking fails from under-eating, not over-logging. Add rice, olive oil, whole milk, or a banana-oat shake before bed.",
      actionLabel: sv ? "Lägg till mellanmål" : "Add a snack",
      href: "/log",
      meal: "snack",
      tone: "coach",
      category: "calories",
    });
  } else if (kcalLeft > 0 && kcalLeft < 180 && ctx.mealsLogged > 0) {
    tips.push({
      id: "close-calories",
      title: sv ? "Du är nära målet" : "You are in the scoring window",
      body: sv
        ? `${kcalLeft} kcal kvar. En frukt, en yoghurt eller att stanna nu räknas som träff om du landar nära målet.`
        : `${kcalLeft} kcal left. A piece of fruit, a yogurt, or stopping now all count as a hit if you land near target.`,
      tone: "win",
      category: "calories",
    });
  }

  if (waterR < 0.4 && ctx.hour >= 13) {
    tips.push({
      id: "water-low",
      title: sv ? `${waterLeft} ml vatten kvar` : `${waterLeft} ml of water left`,
      body: sv
        ? "Törst känns ofta som sug efter snacks. Drick 250–500 ml nu och känn efter hungern om 10 minuter."
        : "Thirst often shows up as snack cravings. Drink 250–500 ml now, then reassess hunger in 10 minutes.",
      tone: "alert",
      category: "water",
    });
  } else if (waterR >= 1) {
    tips.push({
      id: "water-hit",
      title: sv ? "Vätskan är i mål" : "Hydration locked",
      body: sv
        ? "Vattenmålet är nått. Fortsätt dricka runt träningen, men vattenbonusen är redan din."
        : "Water target is hit. Keep sipping around training, but you already earned the water bonus.",
      tone: "win",
      category: "water",
    });
  }

  if (ctx.streak === 0 && ctx.hour >= 19 && ctx.mealsLogged === 0) {
    tips.push({
      id: "save-streak",
      title: sv ? "Rädda kvällens svit" : "Save tonight's streak",
      body: sv
        ? "En loggad måltid håller kedjan vid liv. Snabblägg det du faktiskt åt — du kan rätta gram och makron efteråt."
        : "One logged meal keeps the chain alive. Quick-add whatever you actually ate — you can correct grams and macros afterward.",
      actionLabel: sv ? "Snabblägg" : "Quick add",
      href: "/log",
      tone: "alert",
      category: "habit",
    });
  } else if (ctx.streak >= 2 && ctx.mealsLogged > 0) {
    tips.push({
      id: "streak-live",
      title: sv ? `${ctx.streak} dagars svit är igång` : `${ctx.streak}-day streak is live`,
      body: sv
        ? "Bryt inte kedjan för en rörig dag. Att logga det riktiga talet är vanan."
        : "Do not break the chain for a 'messy' day. Logging the real number is the habit.",
      tone: "win",
      category: "habit",
    });
  }

  tips.push(bmiTip(bmi.category, ctx.goalType, bmi.value, lang));
  tips.push(rotate(goalLibrary(ctx.goalType, lang), ctx.date + ctx.goalType));
  tips.push(rotate(habitLibrary(lang), ctx.date));

  const seen = new Set<string>();
  return tips.filter((tip) => {
    if (seen.has(tip.id)) return false;
    seen.add(tip.id);
    return true;
  });
}

function bmiTip(category: BmiCategory, goal: GoalType, value: number, lang: Lang): Tip {
  const sv = lang === "sv";
  if (category === "underweight") {
    return {
      id: "bmi-under",
      title: sv ? `BMI ${value} — ät med avsikt` : `BMI ${value} — eat on purpose`,
      body: sv
        ? "Prioritera kaloritäta måltider du kan upprepa: havre, ris, nötsmör, hela ägg och en shake om måltiderna är små."
        : "Prioritize calorie-dense meals you can repeat: oats, rice, nut butters, whole eggs, and a shake if meals are small.",
      tone: "coach",
      category: "bmi",
    };
  }
  if (category === "overweight" || category === "obese") {
    return {
      id: "bmi-over",
      title: sv ? `BMI ${value} — volym före förbud` : `BMI ${value} — volume over restriction`,
      body:
        goal === "lose"
          ? sv
            ? "Fyll tallriken med protein och grönsaker först. Hög volym håller hungern nere utan en kraschdiet."
            : "Fill the plate with protein and vegetables first. High volume keeps hunger quiet without needing a crash diet."
          : sv
            ? "Även på bulk eller rekomp, låt 80 % av måltiderna vara vanlig mat. Överskott fungerar bättre när det inte bara är ultraprocessat."
            : "Even on a bulk or recomp, keep 80% of meals whole-food. Surplus works better when it is not all ultra-processed.",
      tone: "coach",
      category: "bmi",
    };
  }
  return {
    id: "bmi-healthy",
    title: sv ? `BMI ${value} ligger i ett hälsosamt spann` : `BMI ${value} is in a healthy band`,
    body: sv
      ? "Skydda det med protein, sömn och en vägning i veckan — inte daglig vågpanik. BMI är en vägledning, inte en dom."
      : "Protect it with protein, sleep, and a weekly weigh-in — not daily scale panic. BMI is a guide, not a verdict.",
    tone: "win",
    category: "bmi",
  };
}

function goalLibrary(goal: GoalType, lang: Lang): Tip[] {
  const name = GOAL_NAME[lang][goal];
  const sv = lang === "sv";
  if (goal === "lose") {
    return [
      {
        id: "cut-fiber",
        title: sv ? `${name}-tips: dubbla fibern` : `${name} tip: double the fiber`,
        body: sv
          ? "Bär, bönor, havre och broccoli saktar matsmältningen. Så känns ett underskott som en måltid, inte ett straff."
          : "Berries, beans, oats, and broccoli slow digestion. That is how a deficit feels like a meal, not a punishment.",
        tone: "coach",
        category: "goal",
      },
      {
        id: "cut-steps",
        title: sv ? `${name}-tips: gå efter maten` : `${name} tip: walk after meals`,
        body: sv
          ? "En 10-minuterspromenad efter lunch och middag hjälper blodsockret och ger extra förbrukning utan mer gymtid."
          : "A 10-minute walk after lunch and dinner improves glucose handling and adds easy expenditure without extra gym time.",
        tone: "coach",
        category: "goal",
      },
      {
        id: "cut-weekend",
        title: sv ? `${name}-tips: planera helgen` : `${name} tip: plan the weekend`,
        body: sv
          ? "Bestäm frukost och ett proteinankare innan lördagen börjar. De flesta deffar spricker på oplanerade eftermiddagar, inte vardagar."
          : "Decide breakfast and a protein anchor before Saturday starts. Most cuts break on unplanned afternoons, not weekdays.",
        tone: "coach",
        category: "goal",
      },
    ];
  }
  if (goal === "gain") {
    return [
      {
        id: "bulk-liquid",
        title: sv ? `${name}-tips: drick en del av kalorierna` : `${name} tip: drink some calories`,
        body: sv
          ? "När aptiten tar slut vinner vätska: mjölk, smoothie eller yoghurt. Du behöver inte tugga varje överskottskalori."
          : "When appetite dies, liquids win: milk, smoothies, or yogurt bowls. Chewing every surplus calorie is optional.",
        tone: "coach",
        category: "goal",
      },
      {
        id: "bulk-progressive",
        title: sv ? `${name}-tips: överskott behöver lyft` : `${name} tip: surplus needs lifts`,
        body: sv
          ? "En bulk utan progressiv överbelastning är bara ett överskott. Nå proteinet, sov 7+ timmar och lägg på lite last varje vecka."
          : "A bulk without progressive overload is just a surplus. Hit protein, sleep 7+ hours, and add a little load each week.",
        tone: "coach",
        category: "goal",
      },
    ];
  }
  if (goal === "recomp") {
    return [
      {
        id: "recomp-protein",
        title: sv ? `${name}-tips: missa aldrig proteinet` : `${name} tip: never miss protein`,
        body: sv
          ? "Rekomp är långsam med flit. Spaken är högt protein plus hård träning, inte ett stort underskott eller överskott."
          : "Recomp is slow on purpose. The lever is high protein plus hard training, not a huge deficit or surplus.",
        tone: "coach",
        category: "goal",
      },
      {
        id: "recomp-patience",
        title: sv ? `${name}-tips: lita på veckotrenden` : `${name} tip: trust the weekly trend`,
        body: sv
          ? "Vikten kan hoppa 1–2 kg av salt och kolhydrater. Använd veckosnitt och bilder, inte ett enda morgontal."
          : "Weight can bounce 1–2 kg from salt and carbs. Use weekly averages and photos, not a single morning number.",
        tone: "coach",
        category: "goal",
      },
    ];
  }
  return [
    {
      id: "hold-repeat",
      title: sv ? `${name}-tips: upprepa måltider som funkar` : `${name} tip: repeat winning meals`,
      body: sv
        ? "Att hålla vikten är en spellista, inte ett nytt album varje dag. Behåll 3–4 standardmåltider du kan logga på sekunder."
        : "Maintenance is a playlist, not a new album every day. Keep 3–4 default meals you can log in seconds.",
      tone: "coach",
      category: "goal",
    },
    {
      id: "hold-sleep",
      title: sv ? `${name}-tips: sömn är ett makro` : `${name} tip: sleep is a macro`,
      body: sv
        ? "Kort sömn höjer hungerhormoner och förstör träningen. Vakta en jämn läggtid lika noga som proteinet."
        : "Short sleep raises hunger hormones and wrecks training. Guard a consistent bedtime the way you guard protein.",
      tone: "coach",
      category: "goal",
    },
  ];
}

function habitLibrary(lang: Lang): Tip[] {
  const sv = lang === "sv";
  return [
    {
      id: "habit-scan",
      title: sv ? "Fota nu, rätta efteråt" : "Photo now, edit later",
      body: sv
        ? "Om du är ute, fota tallriken. Du kan rätta gram och makron i loggen när du kommer hem — minnet av måltiden bleknar fort."
        : "If you are out, scan the plate. You can correct grams and macros in the log when you get home — the memory of the meal fades fast.",
      actionLabel: sv ? "Öppna skannern" : "Open scanner",
      href: "/scan",
      tone: "coach",
      category: "habit",
    },
    {
      id: "habit-scale",
      title: sv ? "Samma våg, samma morgon" : "Same scale, same morning",
      body: sv
        ? "Väg dig efter toaletten, före frukost, 2–4 gånger i veckan. Ritualen betyder mer än decimalen."
        : "Weigh after the bathroom, before breakfast, 2–4 times a week. The ritual matters more than the decimal.",
      actionLabel: sv ? "Logga vägning" : "Log weigh-in",
      href: "/progress",
      tone: "coach",
      category: "habit",
    },
    {
      id: "habit-salt",
      title: sv ? "Salt får vågen att svänga" : "Sodium swings the scale",
      body: sv
        ? "En salt middag kan ge ett kilo vatten över natten. Det är inte fett. Håll kursen 3–4 dagar innan du ändrar kalorierna."
        : "A salty dinner can add a kilo of water overnight. That is not fat. Stay the course for 3–4 days before changing calories.",
      tone: "coach",
      category: "habit",
    },
    {
      id: "habit-veggies",
      title: sv ? "Färg på varje tallrik" : "Color on every plate",
      body: sv
        ? "En näve grönsaker till lunch och middag täcker mycket mikronäring utan ännu ett tillskott."
        : "A fist of vegetables at lunch and dinner covers a lot of micronutrients without another supplement stack.",
      tone: "coach",
      category: "habit",
    },
  ];
}

function capitalize(value: string): string {
  return value.slice(0, 1).toUpperCase() + value.slice(1);
}
