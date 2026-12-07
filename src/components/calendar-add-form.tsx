"use client";

import { useMemo, useState, useTransition } from "react";
import { Plus, X } from "lucide-react";
import { createCalendarShipment } from "@/actions/orders";
import { type Package, type Product } from "@/lib/types";
import { cn, formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type Line = {
  key: string;
  kind: "package" | "product";
  id: string;
  quantity: string;
};

type FieldErrors = {
  customer_name?: string;
  customer_phone?: string;
  location?: string;
  send_on?: string;
  items?: string;
  lines?: Record<string, string>;
};

type CalendarAddFormProps = {
  packages: Pick<Package, "id" | "name">[];
  products: Pick<Product, "id" | "name" | "cost" | "selling_price">[];
  defaultSendOn: string;
};

function emptyLine(): Line {
  return {
    key: crypto.randomUUID(),
    kind: "package",
    id: "",
    quantity: "1",
  };
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-sm text-red-600">{message}</p>;
}

export function CalendarAddForm({
  packages,
  products,
  defaultSendOn,
}: CalendarAddFormProps) {
  const [pending, startTransition] = useTransition();
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [location, setLocation] = useState("");
  const [sendOn, setSendOn] = useState(defaultSendOn);
  const [customerAddress, setCustomerAddress] = useState("");
  const [note, setNote] = useState("");
  const [lines, setLines] = useState<Line[]>([emptyLine()]);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const itemsPayload = useMemo(
    () =>
      lines.map((line) => ({
        kind: line.kind,
        id: line.id,
        quantity: Number(line.quantity) || 0,
      })),
    [lines],
  );

  function updateLine(key: string, patch: Partial<Line>) {
    setLines((prev) =>
      prev.map((line) => (line.key === key ? { ...line, ...patch } : line)),
    );
  }

  function validate(): FieldErrors {
    const next: FieldErrors = { lines: {} };

    if (!customerName.trim()) next.customer_name = "Name is required";
    if (!customerPhone.trim()) next.customer_phone = "Phone is required";
    else if (customerPhone.trim().length < 4) {
      next.customer_phone = "Enter a valid phone";
    }
    if (!location.trim()) next.location = "Location is required";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(sendOn)) {
      next.send_on = "Pick a ship date";
    }

    const filled = lines.filter((line) => line.id);
    if (filled.length === 0) {
      next.items = "Add at least one package or product";
    }

    for (const line of lines) {
      if (!line.id) {
        next.lines![line.key] = "Choose an item";
        continue;
      }
      const qty = Number(line.quantity);
      if (!Number.isFinite(qty) || qty < 1) {
        next.lines![line.key] = "Quantity must be at least 1";
      }
    }

    if (Object.keys(next.lines!).length === 0) delete next.lines;
    return next;
  }

  function resetForm() {
    setCustomerName("");
    setCustomerPhone("");
    setLocation("");
    setSendOn(defaultSendOn);
    setCustomerAddress("");
    setNote("");
    setLines([emptyLine()]);
    setErrors({});
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSuccessMessage(null);
    setServerError(null);

    const nextErrors = validate();
    const hasFieldError =
      Boolean(nextErrors.customer_name) ||
      Boolean(nextErrors.customer_phone) ||
      Boolean(nextErrors.location) ||
      Boolean(nextErrors.send_on) ||
      Boolean(nextErrors.items) ||
      Boolean(nextErrors.lines && Object.keys(nextErrors.lines).length > 0);

    if (hasFieldError) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});

    const formData = new FormData();
    formData.set("customer_name", customerName);
    formData.set("customer_phone", customerPhone);
    formData.set("location", location);
    formData.set("send_on", sendOn);
    formData.set("customer_address", customerAddress);
    formData.set("note", note);
    formData.set(
      "items_json",
      JSON.stringify(
        itemsPayload.filter((line) => line.id && line.quantity > 0),
      ),
    );

    startTransition(async () => {
      const result = await createCalendarShipment({}, formData);
      if (result.error) {
        setServerError(result.error);
        return;
      }
      setSuccessMessage(result.success ?? "Added to calendar");
      resetForm();
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Add to calendar</CardTitle>
        <CardDescription>
          Person, location, ship day, and packages or products for that day.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="customer_name">Person name *</Label>
              <Input
                id="customer_name"
                value={customerName}
                onChange={(e) => {
                  setCustomerName(e.target.value);
                  if (errors.customer_name) {
                    setErrors((prev) => ({ ...prev, customer_name: undefined }));
                  }
                }}
                placeholder="Customer name"
                aria-invalid={Boolean(errors.customer_name)}
                className={cn(
                  errors.customer_name &&
                    "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/30",
                )}
              />
              <FieldError message={errors.customer_name} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="customer_phone">Phone *</Label>
              <Input
                id="customer_phone"
                value={customerPhone}
                onChange={(e) => {
                  setCustomerPhone(e.target.value);
                  if (errors.customer_phone) {
                    setErrors((prev) => ({
                      ...prev,
                      customer_phone: undefined,
                    }));
                  }
                }}
                placeholder="07xxxxxxxx"
                aria-invalid={Boolean(errors.customer_phone)}
                className={cn(
                  errors.customer_phone &&
                    "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/30",
                )}
              />
              <FieldError message={errors.customer_phone} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="location">Location *</Label>
              <Input
                id="location"
                value={location}
                onChange={(e) => {
                  setLocation(e.target.value);
                  if (errors.location) {
                    setErrors((prev) => ({ ...prev, location: undefined }));
                  }
                }}
                maxLength={80}
                placeholder="e.g. Amman — Abdoun"
                aria-invalid={Boolean(errors.location)}
                className={cn(
                  errors.location &&
                    "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/30",
                )}
              />
              <FieldError message={errors.location} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="send_on">Ship to customer *</Label>
              <Input
                id="send_on"
                type="date"
                value={sendOn}
                onChange={(e) => {
                  setSendOn(e.target.value);
                  if (errors.send_on) {
                    setErrors((prev) => ({ ...prev, send_on: undefined }));
                  }
                }}
                aria-invalid={Boolean(errors.send_on)}
                className={cn(
                  errors.send_on &&
                    "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/30",
                )}
              />
              <FieldError message={errors.send_on} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="customer_address">Full address (optional)</Label>
            <Input
              id="customer_address"
              value={customerAddress}
              onChange={(e) => setCustomerAddress(e.target.value)}
              placeholder="Street, building, notes"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="note">Note (optional)</Label>
            <Input
              id="note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Delivery note"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label>Packages & products *</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setLines((prev) => [...prev, emptyLine()])}
              >
                <Plus className="h-4 w-4" />
                Add line
              </Button>
            </div>
            <FieldError message={errors.items} />

            <ul className="space-y-2">
              {lines.map((line) => {
                const lineError = errors.lines?.[line.key];
                return (
                  <li key={line.key} className="space-y-1">
                    <div
                      className={cn(
                        "grid grid-cols-1 gap-2 rounded-xl border bg-slate-50/80 p-3 sm:grid-cols-[7rem_1fr_5rem_auto]",
                        lineError ? "border-red-400" : "border-slate-200",
                      )}
                    >
                      <select
                        value={line.kind}
                        onChange={(e) =>
                          updateLine(line.key, {
                            kind: e.target.value as "package" | "product",
                            id: "",
                          })
                        }
                        className="h-11 rounded-lg border border-slate-300 bg-white px-2 text-sm"
                      >
                        <option value="package">Package</option>
                        <option value="product">Product</option>
                      </select>

                      <select
                        value={line.id}
                        onChange={(e) => {
                          updateLine(line.key, { id: e.target.value });
                          if (errors.lines?.[line.key] || errors.items) {
                            setErrors((prev) => {
                              const linesErrors = { ...prev.lines };
                              delete linesErrors[line.key];
                              return {
                                ...prev,
                                items: undefined,
                                lines:
                                  Object.keys(linesErrors).length > 0
                                    ? linesErrors
                                    : undefined,
                              };
                            });
                          }
                        }}
                        aria-invalid={Boolean(lineError)}
                        className={cn(
                          "h-11 rounded-lg border bg-white px-2 text-sm",
                          lineError ? "border-red-500" : "border-slate-300",
                        )}
                      >
                        <option value="">
                          {line.kind === "package"
                            ? "Choose package"
                            : "Choose product"}
                        </option>
                        {line.kind === "package"
                          ? packages.map((item) => (
                              <option key={item.id} value={item.id}>
                                {item.name}
                              </option>
                            ))
                          : products.map((item) => (
                              <option key={item.id} value={item.id}>
                                {item.name} ·{" "}
                                {formatCurrency(
                                  Number(
                                    item.selling_price != null
                                      ? item.selling_price
                                      : item.cost,
                                  ),
                                )}
                              </option>
                            ))}
                      </select>

                      <Input
                        type="number"
                        min={1}
                        step={1}
                        value={line.quantity}
                        onChange={(e) =>
                          updateLine(line.key, { quantity: e.target.value })
                        }
                        aria-label="Quantity"
                        className={cn(
                          lineError &&
                            "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/30",
                        )}
                      />

                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={lines.length === 1}
                        onClick={() =>
                          setLines((prev) =>
                            prev.filter((row) => row.key !== line.key),
                          )
                        }
                        aria-label="Remove line"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                    <FieldError message={lineError} />
                  </li>
                );
              })}
            </ul>
          </div>

          {serverError ? (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {serverError}
            </p>
          ) : null}
          {successMessage ? (
            <p className="rounded-lg bg-teal-50 px-3 py-2 text-sm text-teal-800">
              {successMessage}
            </p>
          ) : null}

          <Button type="submit" disabled={pending} className="w-full sm:w-auto">
            {pending ? "Saving…" : "Add to this day"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
