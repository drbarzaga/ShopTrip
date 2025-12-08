"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/lib/toast";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Plus,
  MoreVertical,
  Edit2,
  Trash2,
  CheckSquare2,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Circle,
} from "lucide-react";
import { getItemIcon } from "@/lib/item-icons";
import {
  createChecklistItemAction,
  updateChecklistItemAction,
  toggleChecklistItemAction,
  deleteChecklistItemAction,
} from "@/actions/trip-checklist";
import { cn } from "@/lib/utils";

interface ChecklistItem {
  id: string;
  name: string;
  completed: boolean;
  completedAt: Date | null;
  completedBy: string | null;
  order: number;
  createdAt: Date | null;
  updatedAt: Date | null;
}

interface TripChecklistProps {
  tripId: string;
  items: ChecklistItem[];
  canEdit: boolean;
}

export function TripChecklist({
  tripId,
  items: initialItems,
  canEdit,
}: TripChecklistProps) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [isPending, startTransition] = useTransition();
  const [isExpanded, setIsExpanded] = useState(false);

  const handleToggle = (itemId: string, completed: boolean) => {
    if (!canEdit) return;

    startTransition(async () => {
      const result = await toggleChecklistItemAction(itemId, !completed);
      if (result.success) {
        setItems((prev) =>
          prev.map((item) =>
            item.id === itemId
              ? {
                  ...item,
                  completed: !completed,
                  completedAt: !completed ? new Date() : null,
                }
              : item
          )
        );
        router.refresh();
      } else {
        toast.error("Error", {
          description: result.message || "No se pudo actualizar el item",
        });
      }
    });
  };

  const handleDelete = (itemId: string) => {
    if (!canEdit) return;

    startTransition(async () => {
      const result = await deleteChecklistItemAction(itemId);
      if (result.success) {
        setItems((prev) => prev.filter((item) => item.id !== itemId));
        toast.success("Item eliminado");
        router.refresh();
      } else {
        toast.error("Error", {
          description: result.message || "No se pudo eliminar el item",
        });
      }
    });
  };

  const completedCount = items.filter((item) => item.completed).length;
  const totalCount = items.length;
  const progress = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;
  const pendingItems = items.filter((item) => !item.completed);
  const completedItems = items.filter((item) => item.completed);

  return (
    <Card className="overflow-hidden border transition-all hover:shadow-lg">
      {/* Header compacto y elegante */}
      <div
        className={cn(
          "relative overflow-hidden transition-all duration-300",
          isExpanded && "border-b"
        )}
      >
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="w-full p-4 hover:bg-muted/50 transition-colors"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                <CheckSquare2 className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1 min-w-0 text-left">
                <h3 className="font-semibold text-base mb-0.5">Checklist</h3>
                {totalCount > 0 ? (
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 bg-muted rounded-full max-w-[100px]">
                      <div
                        className="h-full bg-primary rounded-full transition-all duration-500"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    <span className="text-xs text-muted-foreground font-medium">
                      {completedCount}/{totalCount}
                    </span>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Agrega items importantes
                  </p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {isExpanded && canEdit && (
                <div onClick={(e) => e.stopPropagation()}>
                  <CreateChecklistItemDialog
                    tripId={tripId}
                    onSuccess={(newItem) => {
                      setItems((prev) => [...prev, newItem]);
                      router.refresh();
                    }}
                  />
                </div>
              )}
              {isExpanded ? (
                <ChevronUp className="h-4 w-4 text-muted-foreground" />
              ) : (
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              )}
            </div>
          </div>
        </button>
      </div>

      {/* Contenido expandible */}
      {isExpanded && (
        <CardContent className="p-0">
          {items.length === 0 ? (
            <div className="p-8 text-center">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-muted/50 mb-3">
                <CheckSquare2 className="h-6 w-6 text-muted-foreground/50" />
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                Tu checklist está vacío. Agrega items importantes para no olvidar nada.
              </p>
              {canEdit && (
                <CreateChecklistItemDialog
                  tripId={tripId}
                  onSuccess={(newItem) => {
                    setItems((prev) => [...prev, newItem]);
                    router.refresh();
                  }}
                />
              )}
            </div>
          ) : (
            <div className="divide-y">
              {/* Items pendientes */}
              {pendingItems.length > 0 && (
                <div className="p-3 space-y-1">
                  {pendingItems.map((item) => (
                    <ChecklistItemRow
                      key={item.id}
                      item={item}
                      onToggle={handleToggle}
                      onDelete={handleDelete}
                      canEdit={canEdit}
                    />
                  ))}
                </div>
              )}

              {/* Items completados */}
              {completedItems.length > 0 && (
                <div className="bg-muted/20 p-3 space-y-1">
                  {completedItems.map((item) => (
                    <ChecklistItemRow
                      key={item.id}
                      item={item}
                      onToggle={handleToggle}
                      onDelete={handleDelete}
                      canEdit={canEdit}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
}

interface ChecklistItemRowProps {
  item: ChecklistItem;
  onToggle: (id: string, completed: boolean) => void;
  onDelete: (id: string) => void;
  canEdit: boolean;
}

function ChecklistItemRow({
  item,
  onToggle,
  onDelete,
  canEdit,
}: ChecklistItemRowProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const ItemIcon = getItemIcon(item.name);

  const handleUpdate = (newName: string) => {
    if (!canEdit || !newName.trim()) return;

    startTransition(async () => {
      const result = await updateChecklistItemAction(item.id, newName);
      if (result.success) {
        setIsEditing(false);
        router.refresh();
      } else {
        toast.error("Error", {
          description: result.message || "No se pudo actualizar el item",
        });
      }
    });
  };

  return (
    <div
      className={cn(
        "group flex items-center gap-3 px-2 py-2 rounded-lg transition-all duration-200",
        item.completed
          ? "opacity-60"
          : "hover:bg-muted/50"
      )}
    >
      <button
        onClick={() => canEdit && onToggle(item.id, item.completed)}
        disabled={!canEdit}
        className={cn(
          "shrink-0 transition-all duration-200",
          canEdit && "cursor-pointer hover:scale-110 active:scale-95",
          !canEdit && "cursor-not-allowed opacity-50"
        )}
      >
        {item.completed ? (
          <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-500" />
        ) : (
          <Circle className="h-5 w-5 text-muted-foreground/30 group-hover:text-primary/60 transition-colors" />
        )}
      </button>

      {isEditing ? (
        <EditChecklistItemInput
          initialValue={item.name}
          onSave={handleUpdate}
          onCancel={() => setIsEditing(false)}
          disabled={isPending}
        />
      ) : (
        <>
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <ItemIcon
              className={cn(
                "h-4 w-4 shrink-0 transition-colors",
                item.completed
                  ? "text-muted-foreground/40"
                  : "text-primary/70"
              )}
            />
            <span
              className={cn(
                "text-sm flex-1 transition-all",
                item.completed
                  ? "line-through text-muted-foreground"
                  : "text-foreground font-medium"
              )}
            >
              {item.name}
            </span>
          </div>
          {canEdit && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <MoreVertical className="h-3.5 w-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setIsEditing(true)}>
                  <Edit2 className="mr-2 h-4 w-4" />
                  Editar
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => onDelete(item.id)}
                  className="text-destructive"
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Eliminar
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </>
      )}
    </div>
  );
}

interface EditChecklistItemInputProps {
  initialValue: string;
  onSave: (value: string) => void;
  onCancel: () => void;
  disabled?: boolean;
}

function EditChecklistItemInput({
  initialValue,
  onSave,
  onCancel,
  disabled,
}: EditChecklistItemInputProps) {
  const [value, setValue] = useState(initialValue);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (value.trim()) {
      onSave(value.trim());
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex-1 flex items-center gap-2">
      <Input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={() => {
          if (value.trim() !== initialValue.trim()) {
            onSave(value.trim());
          } else {
            onCancel();
          }
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            onCancel();
          }
        }}
        disabled={disabled}
        className="h-8 text-sm"
        autoFocus
      />
    </form>
  );
}

interface CreateChecklistItemDialogProps {
  tripId: string;
  onSuccess?: (item: ChecklistItem) => void;
}

function CreateChecklistItemDialog({
  tripId,
  onSuccess,
}: CreateChecklistItemDialogProps) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const [name, setName] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    startTransition(async () => {
      const result = await createChecklistItemAction(tripId, name.trim());
      if (result.success && result.data) {
        toast.success("Item agregado");
        setName("");
        setOpen(false);
        if (onSuccess) {
          onSuccess({
            id: result.data.id,
            name: name.trim(),
            completed: false,
            completedAt: null,
            completedBy: null,
            order: 0,
            createdAt: new Date(),
            updatedAt: new Date(),
          });
        }
        router.refresh();
      } else {
        toast.error("Error", {
          description: result.message || "No se pudo agregar el item",
        });
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="gap-2 h-8">
          <Plus className="h-3.5 w-3.5" />
          <span className="text-xs">Agregar</span>
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Agregar Item</DialogTitle>
          <DialogDescription>
            Agrega un item importante al checklist del viaje.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Nombre del Item</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="ej: Pasaporte, Seguro de viaje..."
                disabled={isPending}
                autoFocus
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setOpen(false);
                setName("");
              }}
              disabled={isPending}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={isPending || !name.trim()}>
              Agregar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
