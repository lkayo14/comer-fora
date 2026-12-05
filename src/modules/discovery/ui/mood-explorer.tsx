"use client";

import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { useState } from "react";
import type { Occasion } from "@/modules/restaurants/domain/vocabulary";
import { SafeImage } from "@/shared/ui/safe-image";
import { cn } from "@/shared/utils";
import { getExperiencesForMood, MOODS } from "../domain/moods";

/**
 * Organização visual em dois níveis:
 * Nível 1: 7 Moods com fotografias reais coerentes com cada ocasião.
 * Nível 2: 4 Experiências visuais do Mood selecionado.
 * 100% determinístico — zero chamadas de IA.
 */
export function MoodExplorer() {
  const [selectedMood, setSelectedMood] = useState<Occasion>("date");

  const activeMoodDef = MOODS.find((m) => m.id === selectedMood) ?? MOODS[0]!;
  const experiences = getExperiencesForMood(selectedMood);

  return (
    <section aria-labelledby="moods-heading" className="space-y-5">
      <div className="flex items-end justify-between gap-4">
        <h2
          id="moods-heading"
          className="text-xl font-bold tracking-tight text-ink sm:text-2xl"
        >
          Qual é o clima?
        </h2>
        <Link
          href={`/explore?occasion=${activeMoodDef.id}&source=mood`}
          className="inline-flex min-h-9 shrink-0 items-center gap-1 text-xs font-semibold text-coral-text transition-colors hover:text-coral sm:text-sm"
        >
          Ver todos em {activeMoodDef.shortLabel}
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {/* Nível 1: 7 Moods fotográficos
          Mobile: trilho horizontal com snap e peek claro
          Tablet: grade 4 colunas sem cortes
          Desktop: grade 7 colunas em linha única */}
      <div
        role="group"
        aria-label="Ocasiões e Moods"
        className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 py-1.5 sm:mx-0 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0 sm:py-0 lg:grid-cols-7"
      >
        {MOODS.map((mood) => {
          const isSelected = mood.id === selectedMood;
          return (
            <button
              key={mood.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setSelectedMood(mood.id)}
              className={cn(
                "group relative aspect-[4/5] w-[136px] shrink-0 snap-start overflow-hidden rounded-2xl bg-sand text-left transition-all duration-200 sm:aspect-[4/3] sm:w-auto lg:aspect-[4/5]",
                isSelected
                  ? "ring-2 ring-coral ring-offset-2 ring-offset-cream shadow-md"
                  : "ring-1 ring-black/5 hover:-translate-y-0.5 hover:shadow-md"
              )}
            >
              <SafeImage
                src={mood.imageUrl}
                alt={mood.imageAlt}
                fill
                priority={mood.id === "date" || mood.id === "friends" || mood.id === "family"}
                sizes="(max-width: 640px) 140px, (max-width: 1024px) 25vw, 15vw"
                fallbackLabel={mood.label}
                className="object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div
                aria-hidden="true"
                className={cn(
                  "absolute inset-0 bg-gradient-to-t transition-opacity",
                  isSelected
                    ? "from-black/80 via-black/25 to-black/10"
                    : "from-black/75 via-black/15 to-transparent group-hover:from-black/80"
                )}
              />

              {isSelected ? (
                <span
                  aria-hidden="true"
                  className="absolute right-2.5 top-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-coral text-white shadow-sm"
                >
                  <Check className="h-3.5 w-3.5 stroke-[2.75]" />
                </span>
              ) : null}

              <span className="absolute inset-x-0 bottom-0 block p-3">
                <span className="block text-sm font-bold leading-tight text-white drop-shadow-xs">
                  {mood.label}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Nível 2: 4 Experiências do Mood selecionado */}
      <div className="space-y-3 pt-1">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-ink-muted">
            Experiências para{" "}
            <span className="text-ink">{activeMoodDef.label}</span>
          </h3>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {experiences.map((exp) => (
            <Link
              key={exp.slug}
              href={`/explore?experience=${exp.slug}&source=mood`}
              className="group relative aspect-[16/10] overflow-hidden rounded-2xl bg-sand ring-1 ring-black/5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
            >
              <SafeImage
                src={exp.imageUrl}
                alt={`Experiência ${exp.title} — ${exp.subtitle}`}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 25vw"
                fallbackLabel={exp.title}
                className="object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent"
              />
              <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4">
                <p className="text-sm font-bold leading-snug text-white sm:text-base">
                  {exp.title}
                </p>
                <p className="mt-0.5 hidden line-clamp-1 text-xs text-white/85 sm:block">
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
