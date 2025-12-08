"use server";

import { db } from "@/db";
import { tripChecklistItem, trip, member } from "@/db/schema";
import { success, failure } from "@/lib/actions/helpers";
import type { ActionResult } from "@/types/actions";
import { getSession } from "@/lib/auth-server";
import { redirect } from "next/navigation";
import { eq, and, asc } from "drizzle-orm";
import { getUserRoleInTripOrganization } from "@/actions/trip-items";

/**
 * Obtiene todos los items del checklist de un viaje
 */
export async function getTripChecklistItems(tripId: string) {
  try {
    const items = await db
      .select({
        id: tripChecklistItem.id,
        tripId: tripChecklistItem.tripId,
        name: tripChecklistItem.name,
        completed: tripChecklistItem.completed,
        completedAt: tripChecklistItem.completedAt,
        completedBy: tripChecklistItem.completedBy,
        order: tripChecklistItem.order,
        createdAt: tripChecklistItem.createdAt,
        updatedAt: tripChecklistItem.updatedAt,
      })
      .from(tripChecklistItem)
      .where(eq(tripChecklistItem.tripId, tripId))
      .orderBy(asc(tripChecklistItem.order), asc(tripChecklistItem.createdAt));

    return items;
  } catch (error) {
    console.error("Error getting checklist items:", error);
    return [];
  }
}

/**
 * Crea un nuevo item en el checklist
 */
export async function createChecklistItemAction(
  tripId: string,
  name: string
): Promise<ActionResult<{ id: string }>> {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  try {
    // Verificar que el viaje existe y obtener información
    const tripData = await db
      .select({
        id: trip.id,
        userId: trip.userId,
        organizationId: trip.organizationId,
      })
      .from(trip)
      .where(eq(trip.id, tripId))
      .limit(1);

    if (tripData.length === 0) {
      return await failure("Viaje no encontrado");
    }

    const tripRecord = tripData[0];

    // Verificar permisos: si es personal, debe ser el creador; si es de organización, debe ser miembro
    if (!tripRecord.organizationId) {
      if (tripRecord.userId !== session.user.id) {
        return await failure("No tienes permisos para editar este checklist");
      }
    } else {
      const userRole = await getUserRoleInTripOrganization(
        session.user.id,
        tripId
      );
      if (!userRole) {
        return await failure("No tienes permisos para editar este checklist");
      }
    }

    // Obtener el máximo orden actual para agregar el nuevo item al final
    const existingItems = await db
      .select({ order: tripChecklistItem.order })
      .from(tripChecklistItem)
      .where(eq(tripChecklistItem.tripId, tripId))
      .orderBy(asc(tripChecklistItem.order))
      .limit(1);

    const maxOrder =
      existingItems.length > 0
        ? Math.max(...existingItems.map((item) => item.order || 0))
        : -1;

    const itemId = crypto.randomUUID();

    await db.insert(tripChecklistItem).values({
      id: itemId,
      tripId,
      name: name.trim(),
      completed: false,
      order: maxOrder + 1,
    });

    return await success({ id: itemId }, "Item agregado al checklist");
  } catch (error) {
    console.error("Error creating checklist item:", error);
    const message =
      (error as Error).message ||
      "Ocurrió un error al crear el item del checklist";
    return await failure(message);
  }
}

/**
 * Actualiza un item del checklist
 */
export async function updateChecklistItemAction(
  itemId: string,
  name: string
): Promise<ActionResult<void>> {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  try {
    // Verificar que el item existe y obtener el tripId
    const itemData = await db
      .select({
        tripId: tripChecklistItem.tripId,
      })
      .from(tripChecklistItem)
      .where(eq(tripChecklistItem.id, itemId))
      .limit(1);

    if (itemData.length === 0) {
      return await failure("Item no encontrado");
    }

    const tripId = itemData[0].tripId;

    // Verificar permisos
    const tripData = await db
      .select({
        userId: trip.userId,
        organizationId: trip.organizationId,
      })
      .from(trip)
      .where(eq(trip.id, tripId))
      .limit(1);

    if (tripData.length === 0) {
      return await failure("Viaje no encontrado");
    }

    const tripRecord = tripData[0];

    if (!tripRecord.organizationId) {
      if (tripRecord.userId !== session.user.id) {
        return await failure("No tienes permisos para editar este checklist");
      }
    } else {
      const userRole = await getUserRoleInTripOrganization(
        session.user.id,
        tripId
      );
      if (userRole !== "owner" && userRole !== "admin") {
        return await failure("No tienes permisos para editar este checklist");
      }
    }

    await db
      .update(tripChecklistItem)
      .set({
        name: name.trim(),
      })
      .where(eq(tripChecklistItem.id, itemId));

    return await success(undefined, "Item actualizado");
  } catch (error) {
    console.error("Error updating checklist item:", error);
    const message =
      (error as Error).message ||
      "Ocurrió un error al actualizar el item del checklist";
    return await failure(message);
  }
}

/**
 * Marca un item del checklist como completado o no completado
 */
export async function toggleChecklistItemAction(
  itemId: string,
  completed: boolean
): Promise<ActionResult<void>> {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  try {
    // Verificar que el item existe y obtener el tripId
    const itemData = await db
      .select({
        tripId: tripChecklistItem.tripId,
      })
      .from(tripChecklistItem)
      .where(eq(tripChecklistItem.id, itemId))
      .limit(1);

    if (itemData.length === 0) {
      return await failure("Item no encontrado");
    }

    const tripId = itemData[0].tripId;

    // Verificar permisos: cualquier miembro puede marcar items como completados
    const tripData = await db
      .select({
        userId: trip.userId,
        organizationId: trip.organizationId,
      })
      .from(trip)
      .where(eq(trip.id, tripId))
      .limit(1);

    if (tripData.length === 0) {
      return await failure("Viaje no encontrado");
    }

    const tripRecord = tripData[0];

    if (!tripRecord.organizationId) {
      if (tripRecord.userId !== session.user.id) {
        return await failure("No tienes permisos para editar este checklist");
      }
    } else {
      const userRole = await getUserRoleInTripOrganization(
        session.user.id,
        tripId
      );
      if (!userRole) {
        return await failure("No tienes permisos para editar este checklist");
      }
    }

    await db
      .update(tripChecklistItem)
      .set({
        completed,
        completedAt: completed ? new Date() : null,
        completedBy: completed ? session.user.id : null,
      })
      .where(eq(tripChecklistItem.id, itemId));

    return await success(
      undefined,
      completed ? "Item marcado como completado" : "Item marcado como pendiente"
    );
  } catch (error) {
    console.error("Error toggling checklist item:", error);
    const message =
      (error as Error).message ||
      "Ocurrió un error al actualizar el item del checklist";
    return await failure(message);
  }
}

/**
 * Elimina un item del checklist
 */
export async function deleteChecklistItemAction(
  itemId: string
): Promise<ActionResult<void>> {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  try {
    // Verificar que el item existe y obtener el tripId
    const itemData = await db
      .select({
        tripId: tripChecklistItem.tripId,
      })
      .from(tripChecklistItem)
      .where(eq(tripChecklistItem.id, itemId))
      .limit(1);

    if (itemData.length === 0) {
      return await failure("Item no encontrado");
    }

    const tripId = itemData[0].tripId;

    // Verificar permisos
    const tripData = await db
      .select({
        userId: trip.userId,
        organizationId: trip.organizationId,
      })
      .from(trip)
      .where(eq(trip.id, tripId))
      .limit(1);

    if (tripData.length === 0) {
      return await failure("Viaje no encontrado");
    }

    const tripRecord = tripData[0];

    if (!tripRecord.organizationId) {
      if (tripRecord.userId !== session.user.id) {
        return await failure("No tienes permisos para eliminar este item");
      }
    } else {
      const userRole = await getUserRoleInTripOrganization(
        session.user.id,
        tripId
      );
      if (userRole !== "owner" && userRole !== "admin") {
        return await failure("No tienes permisos para eliminar este item");
      }
    }

    await db.delete(tripChecklistItem).where(eq(tripChecklistItem.id, itemId));

    return await success(undefined, "Item eliminado");
  } catch (error) {
    console.error("Error deleting checklist item:", error);
    const message =
      (error as Error).message ||
      "Ocurrió un error al eliminar el item del checklist";
    return await failure(message);
  }
}

