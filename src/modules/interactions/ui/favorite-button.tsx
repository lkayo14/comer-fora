"use client";

import { Heart } from "lucide-react";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { apiRequest, ApiClientError } from "@/shared/http/api-client";
import { useToast } from "@/shared/ui/toast";
import { cn } from "@/shared/utils";

interface FavoriteButtonProps {
  restaurantId: string;
  restaurantName: string;
  initialIsFavorite: boolean;
  variant?: "icon" | "pill";
  refreshOnRemove?: boolean;
}

export function FavoriteButton({
  restaurantId,
  restaurantName,
  initialIsFavorite,
  variant = "icon",
  refreshOnRemove = false,
}: FavoriteButtonProps) {
  const [isFavorite, setIsFavorite] = useState(initialIsFavorite);
  const [busy, setBusy] = useState(false);
  const [, startTransition] = useTransition();
  const { showToast } = useToast();
  const router = useRouter();

  async function handleToggle(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();
    if (busy) return;

    const next = !isFavorite;
    setIsFavorite(next);
    setBusy(true);

    try {
      if (next) {
        await apiRequest("/api/favorites", {
          method: "POST",
          body: { restaurantId },
        });
        showToast(`${restaurantName} salvo nos favoritos.`);
      } else {
        await apiRequest(`/api/favorites/${restaurantId}`, {
          method: "DELETE",
        });
        showToast(`${restaurantName} removido dos favoritos.`, "info");
        if (refreshOnRemove) {
          startTransition(() => {
            router.refresh();
          });
        }
      }
    } catch (err) {
      setIsFavorite(!next);
      const message =
        err instanceof ApiClientError
          ? err.message
          : "Não foi possível atualizar seus favoritos.";
      showToast(message, "error");
    } finally {
      setBusy(false);
    }
  }

  if (variant === "pill") {
    return (
      <button
        type="button"
        onClick={handleToggle}
        disabled={busy}
        aria-pressed={isFavorite}
        aria-label={
          isFavorite
            ? `Remover ${restaurantName} dos favoritos`
            : `Salvar ${restaurantName} nos favoritos`
        }
        className={cn(
          "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors disabled:opacity-60",
          isFavorite
            ? "border-coral/30 bg-coral-soft text-coral-text"
            : "border-border bg-surface text-ink hover:bg-sand"
        )}
      >
        <Heart
          className={cn("h-4 w-4", isFavorite && "fill-coral text-coral")}
          aria-hidden="true"
        />
        {isFavorite ? "Salvo nos favoritos" : "Favoritar"}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={busy}
      aria-pressed={isFavorite}
      aria-label={
        isFavorite
          ? `Remover ${restaurantName} dos favoritos`
          : `Salvar ${restaurantName} nos favoritos`
      }
      className={cn(
        "flex h-11 w-11 items-center justify-center rounded-full border shadow-sm backdrop-blur-sm transition-transform active:scale-95 disabled:opacity-60",
        isFavorite
          ? "border-coral/30 bg-surface text-coral"
          : "border-white/50 bg-surface/90 text-ink hover:bg-surface"
      )}
    >
      <Heart
        className={cn("h-5 w-5", isFavorite && "fill-coral text-coral")}
        aria-hidden="true"
      />
    </button>
  );
}
