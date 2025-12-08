"use client";

import Image from "next/image";
import { useCityImage } from "@/hooks/use-city-image";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft,
  MapPin,
  Calendar,
  RefreshCw,
  Pencil,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { TripCityImage } from "@/components/trip-city-image";
import { EditTripDialog } from "@/components/edit-trip-dialog";
import { DeleteTripDialog } from "@/components/delete-trip-dialog";

function getDaysUntilTrip(startDate: Date | null): number | null {
  if (!startDate) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const tripDate = new Date(startDate);
  tripDate.setHours(0, 0, 0, 0);

  const diffTime = tripDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  return diffDays;
}

function formatDaysRemaining(days: number): string {
  if (days < 0) {
    return `Hace ${Math.abs(days)} día${Math.abs(days) !== 1 ? "s" : ""}`;
  }
  if (days === 0) {
    return "Hoy";
  }
  if (days === 1) {
    return "Mañana";
  }
  return `${days} días restantes`;
}

function CoverDaysRemainingBadge({ startDate }: { startDate: Date | null }) {
  const daysRemaining = getDaysUntilTrip(startDate);

  if (daysRemaining === null) {
    return null;
  }

  return (
    <div
      className={cn(
        "px-2 py-1 sm:px-3 sm:py-1.5 rounded-md sm:rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap backdrop-blur-sm border",
        daysRemaining < 0
          ? "bg-white/10 border-white/20 text-white/70"
          : daysRemaining === 0
            ? "bg-orange-500/90 border-orange-400/50 text-white"
            : daysRemaining <= 7
              ? "bg-blue-500/90 border-blue-400/50 text-white"
              : "bg-white/20 border-white/30 text-white"
      )}
    >
      {formatDaysRemaining(daysRemaining)}
    </div>
  );
}

interface TripHeaderCoverProps {
  trip: {
    id: string;
    name: string;
    destination: string | null;
    startDate: Date | null;
    endDate: Date | null;
  };
  canEdit: boolean;
  canDelete: boolean;
}

function formatDate(date: Date | null): string {
  if (!date) return "No establecida";
  // Usar los componentes de fecha directamente para evitar problemas de zona horaria
  const dateObj = new Date(date);
  // Extraer año, mes y día usando métodos locales para mantener la fecha original
  const year = dateObj.getFullYear();
  const month = dateObj.getMonth();
  const day = dateObj.getDate();
  // Crear una nueva fecha con los componentes locales para formatear
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(year, month, day));
}

export function TripHeaderCover({
  trip,
  canEdit,
  canDelete,
}: TripHeaderCoverProps) {
  const { imageUrl, isLoading } = useCityImage(trip.destination);

  return (
    <div className="relative w-full overflow-hidden">
      {/* Cover Image */}
      <div className="relative h-[280px] sm:h-[320px] md:h-[400px] lg:h-[450px]">
        {/* Imagen de fondo */}
        {isLoading ? (
          <div className="absolute inset-0 bg-gradient-to-br from-muted via-muted/80 to-muted animate-pulse" />
        ) : imageUrl ? (
          <Image
            src={imageUrl}
            alt={trip.destination || trip.name}
            fill
            className="object-cover"
            sizes="100vw"
            priority
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-primary/10 to-muted" />
        )}

        {/* Overlay oscuro para mejorar legibilidad */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/40 to-black/60" />

        {/* Contenido sobre la imagen */}
        <div className="relative z-10 h-full flex flex-col">
          {/* Botón de volver y acciones */}
          <div className="flex items-center justify-between p-4 sm:p-6">
            <Link href="/trips">
              <Button
                variant="ghost"
                size="sm"
                className="text-white hover:bg-white/20 hover:text-white border-white/20 backdrop-blur-sm"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                <span className="hidden sm:inline">Volver a Viajes</span>
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => window.location.reload()}
                className="text-white hover:bg-white/20 hover:text-white border-white/20 backdrop-blur-sm h-8 w-8 sm:h-9 sm:w-auto sm:px-3 p-0"
                aria-label="Recargar página"
              >
                <RefreshCw className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">Recargar</span>
              </Button>
              {canEdit && (
                <EditTripDialog
                  trip={{
                    id: trip.id,
                    name: trip.name,
                    destination: trip.destination,
                    startDate: trip.startDate,
                    endDate: trip.endDate,
                  }}
                  trigger={
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-white hover:bg-white/20 hover:text-white border-white/20 backdrop-blur-sm h-8 w-8 sm:h-9 sm:w-auto sm:px-3 p-0"
                      aria-label="Editar viaje"
                    >
                      <Pencil className="h-4 w-4 sm:mr-2" />
                      <span className="hidden sm:inline">Editar</span>
                    </Button>
                  }
                />
              )}
              {canDelete && (
                <DeleteTripDialog
                  tripId={trip.id}
                  tripName={trip.name}
                  trigger={
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-white hover:bg-white/20 hover:text-white border-white/20 backdrop-blur-sm h-8 w-8 sm:h-9 sm:w-auto sm:px-3 p-0"
                      aria-label="Eliminar viaje"
                    >
                      <Trash2 className="h-4 w-4 sm:mr-2" />
                      <span className="hidden sm:inline">Eliminar</span>
                    </Button>
                  }
                />
              )}
            </div>
          </div>

          {/* Información principal del viaje */}
          <div className="flex-1 flex flex-col justify-end p-4 sm:p-6 pb-8">
            <div className="space-y-4">
              {/* Nombre del viaje y destino */}
              <div className="flex items-start gap-2 sm:gap-3 md:gap-4">
                <TripCityImage
                  destination={trip.destination}
                  size="lg"
                  className="border-2 border-white/30 shadow-lg shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-1.5 sm:mb-2 drop-shadow-lg">
                    {trip.name}
                  </h1>
                  {trip.destination && (
                    <div className="flex items-center gap-1.5 sm:gap-2 text-white/90">
                      <MapPin className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" />
                      <span className="text-base sm:text-lg md:text-xl font-medium">
                        {trip.destination}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Fechas y días restantes */}
              <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-white/90">
                {trip.startDate && (
                  <div className="flex items-center gap-1.5 bg-white/10 backdrop-blur-sm rounded-md sm:rounded-lg px-2 py-1.5 sm:px-3 sm:py-2 border border-white/20">
                    <Calendar className="h-3 w-3 sm:h-4 sm:w-4 shrink-0" />
                    <span className="text-xs sm:text-sm md:text-base font-medium">
                      {formatDate(trip.startDate)}
                    </span>
                  </div>
                )}
                {trip.endDate && trip.startDate && (
                  <span className="text-white/60 hidden sm:inline text-sm">
                    →
                  </span>
                )}
                {trip.endDate && (
                  <div className="flex items-center gap-1.5 bg-white/10 backdrop-blur-sm rounded-md sm:rounded-lg px-2 py-1.5 sm:px-3 sm:py-2 border border-white/20">
                    <Calendar className="h-3 w-3 sm:h-4 sm:w-4 shrink-0" />
                    <span className="text-xs sm:text-sm md:text-base font-medium">
                      {formatDate(trip.endDate)}
                    </span>
                  </div>
                )}
                {trip.startDate && (
                  <div className="ml-auto">
                    <CoverDaysRemainingBadge startDate={trip.startDate} />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
