"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deleteSupplier } from "@/actions/suppliers";
import { Button } from "@/components/ui/button";

export function DeleteSupplierButton({
  id,
  name,
}: {
  id: string;
  name: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onDelete() {
    if (!confirm(`Delete supplier “${name}”?`)) return;
    setError(null);
    startTransition(async () => {
      const result = await deleteSupplier(id);
      if (result.error) setError(result.error);
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={onDelete}
        disabled={pending}
        aria-label={`Delete ${name}`}
        className="text-slate-500 hover:text-red-600"
      >
        <Trash2 className="h-4 w-4" />
      </Button>
      {error ? (
        <p className="max-w-[12rem] text-right text-xs text-red-600">{error}</p>
      ) : null}
    </div>
  );
}
