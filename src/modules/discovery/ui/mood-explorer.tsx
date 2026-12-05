"use client";

import Link from "next/link";
import {
  ArrowRight,
  Baby,
  Coffee,
  Compass,
  Heart,
  MoonStar,
  Sparkles,
  Users,
} from "lucide-react";
import { useState } from "react";
import type { Occasion } from "@/modules/restaurants/domain/vocabulary";
import { SafeImage } from "@/shared/ui/safe-image";
import { cn } from "@/shared/utils";
import {
  getExperiencesForMood,
  MOODS,
  type MoodDefinition,
} from "../domain/moods";

const MOOD_ICONS: Record<MoodDefinition["iconName"], typeof Heart> = {
  Heart,
  Users,
  Baby,
  MoonStar,
  Coffee,
  Sparkles,
  Compass,
};

/**
 * Organização em dois níveis inspirada na referência de Moods:
 * Nível 1: 7 Moods de ocasião (sem misturar culinária e sem itens bloqueados).
 * Nível 2: 4 Experiências visuais do Mood selecionado.
 * 100% determinístico — zero chamadas de IA.
 */
export function MoodExplorer() {
  const [selectedMood, setSelectedMood] = useState<Occasion>("date");

  const activeMoodDef = MOODS.find((m) => m.id === selectedMood) ?? MOODS[0]!;
  const experiences = getExperiencesForMood(selectedMood);

  return (
    <section aria-labelledby="moods-heading" className="space-y-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            id="moods-heading"
            className="font-editorial text-2xl font-semibold tracking-tight text-ink sm:text-3xl"
          >
            Comece pelo seu Mood
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Escolha o momento e explore experiências curadas sem precisar saber o restaurante.
          </p>
        </div>
      </div>

      {/* Nível 1: 7 Moods (scroll horizontal no mobile, 7 colunas no desktop) */}
      <div
        role="group"
        aria-label="Ocasiões e Moods"
        className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0 lg:grid lg:grid-cols-7 lg:overflow-visible"
      >
        {MOODS.map((mood) => {
          const Icon = MOOD_ICONS[mood.iconName];
          const isSelected = mood.id === selectedMood;
          return (
            <button
              key={mood.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setSelectedMood(mood.id)}
              className={cn(
                "group flex min-h-24 min-w-[116px] shrink-0 flex-col items-center justify-center gap-2.5 rounded-3xl border px-3 py-4 text-center transition-all lg:min-w-0",
                isSelected
                  ? "border-coral bg-coral text-white shadow-md shadow-coral/20"
                  : "border-border bg-surface text-ink hover:border-coral/40 hover:bg-coral-soft/40"
              )}
            >
              <span
                className={cn(
                  "flex h-11 w-11 items-center justify-center rounded-2xl transition-colors",
                  isSelected
                    ? "bg-white/20 text-white"
                    : "bg-cream text-coral-text group-hover:bg-coral-soft"
                )}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-xs font-semibold leading-tight">
                {mood.shortLabel}
              </span>
            </button>
          );
        })}
      </div>

      {/* Nível 2: 4 Experiências do Mood selecionado */}
      <div className="space-y-4 rounded-3xl border border-border/80 bg-surface/75 p-5 sm:p-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-editorial text-xl font-semibold text-ink">
              {activeMoodDef.label}
            </h3>
            <p className="text-sm text-ink-muted">{activeMoodDef.description}</p>
          </div>
          <Link
            href={`/explore?occasion=${activeMoodDef.id}&source=mood`}
            className="inline-flex min-h-10 items-center gap-1.5 self-start rounded-full border border-border bg-surface px-4 text-xs font-semibold text-coral-text transition-colors hover:border-coral/40 hover:bg-coral-soft/60 sm:self-auto"
          >
            Ver todos os lugares de {activeMoodDef.label}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {experiences.map((exp) => (
            <Link
              key={exp.slug}
              href={`/explore?experience=${exp.slug}&source=mood`}
              className="group relative aspect-[16/11] overflow-hidden rounded-2xl bg-sand shadow-xs transition-transform hover:-translate-y-0.5 hover:shadow-md"
            >
              <SafeImage
                src={exp.imageUrl}
                alt={`Experiência ${exp.title}`}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 25vw"
                fallbackLabel={exp.title}
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-3.5 sm:p-4">
                <p className="font-editorial text-base font-semibold leading-tight text-white sm:text-lg">
                  {exp.title}
                </p>
                <p className="mt-0.5 line-clamp-1 text-xs text-white/85">
                  {exp.subtitle}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
