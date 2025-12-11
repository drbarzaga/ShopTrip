import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getAppName() {
  return process.env.NEXT_PUBLIC_APP_NAME || "Shop Trip";
}

/**
 * Genera un slug a partir de un texto
 */
export function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "") // Remover caracteres especiales
    .replace(/[\s_-]+/g, "-") // Reemplazar espacios y guiones bajos con guiones
    .replace(/^-+|-+$/g, ""); // Remover guiones al inicio y final
}

/**
 * Genera un slug único agregando un sufijo numérico si es necesario
 */
export async function generateUniqueSlug(
  baseSlug: string,
  checkExists: (slug: string) => Promise<boolean>
): Promise<string> {
  let slug = baseSlug;
  let counter = 1;

  while (await checkExists(slug)) {
    slug = `${baseSlug}-${counter}`;
    counter++;
  }

  return slug;
}

/**
 * Formatea una fecha usando UTC para evitar problemas de zona horaria.
 * Las fechas de viajes se guardan como fechas sin hora específica, por lo que
 * debemos usar métodos UTC para mostrar exactamente la fecha guardada.
 */
export function formatTripDate(
  date: Date | null,
  locale: string = "es-ES"
): string {
  if (!date) return "No establecida";

  // Usar métodos UTC para evitar problemas de zona horaria
  // Las fechas se guardan como timestamps y pueden ser interpretadas como UTC
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const day = date.getUTCDate();

  // Crear una fecha UTC y formatearla usando timeZone: 'UTC' para evitar conversiones
  const utcDate = new Date(Date.UTC(year, month, day));
  return new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(utcDate);
}

/**
 * Formatea una fecha para usar en inputs de tipo date (YYYY-MM-DD).
 * Usa métodos UTC para evitar problemas de zona horaria.
 */
export function formatDateForInput(date: Date | null): string {
  if (!date) return "";

  // Usar métodos UTC para evitar problemas de zona horaria
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

/**
 * Calcula los días hasta el inicio de un viaje usando UTC para evitar problemas de zona horaria.
 * Retorna null si no hay fecha de inicio.
 */
export function getDaysUntilTrip(startDate: Date | null): number | null {
  if (!startDate) return null;

  // Crear fecha de hoy en UTC a medianoche
  const today = new Date();
  const todayUTC = new Date(
    Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate())
  );

  // Crear fecha del viaje en UTC a medianoche
  const tripDateUTC = new Date(
    Date.UTC(
      startDate.getUTCFullYear(),
      startDate.getUTCMonth(),
      startDate.getUTCDate()
    )
  );

  // Calcular diferencia en días
  const diffTime = tripDateUTC.getTime() - todayUTC.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  return diffDays;
}
