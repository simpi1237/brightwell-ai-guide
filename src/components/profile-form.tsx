import { useState, type FormEvent, type ReactNode } from "react";
import { z } from "zod";

import { Field, invalid } from "@/components/health-ui";
import { OptionSelect } from "@/components/option-select";
import { TagInput } from "@/components/tag-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fieldErrors } from "@/lib/form-errors";
import type { Profile } from "@/services/types";

const GENDERS = ["Female", "Male", "Non-binary", "Prefer not to say"];
const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "Unknown"];

const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep this under ${max} characters`)
    .transform((v) => v || null);

const profileSchema = z.object({
  fullName: z.string().trim().min(1, "Enter your name").max(120, "Keep this under 120 characters"),
  dateOfBirth: z
    .string()
    .transform((v) => v || null)
    .refine((v) => v === null || (v > "1900-01-01" && new Date(v) <= new Date()), {
      message: "Enter a date of birth in the past",
    }),
  gender: optional(40),
  bloodGroup: optional(10),
  allergies: z.array(z.string()).max(30),
  conditions: z.array(z.string()).max(30),
  emergencyName: optional(120),
  emergencyRelation: optional(60),
  emergencyPhone: z
    .string()
    .trim()
    .refine((v) => v === "" || /^[+()\d\s.-]{5,40}$/.test(v), "Enter a valid phone number")
    .transform((v) => v || null),
});

export function ProfileForm({
  initial,
  submitLabel,
  saving,
  onSave,
  secondary,
}: {
  initial: Profile | null;
  submitLabel: string;
  saving: boolean;
  onSave: (profile: Profile) => void;
  secondary?: ReactNode;
}) {
  const [form, setForm] = useState({
    fullName: initial?.fullName ?? "",
    dateOfBirth: initial?.dateOfBirth ?? "",
    gender: initial?.gender ?? "",
    bloodGroup: initial?.bloodGroup ?? "",
    allergies: initial?.allergies ?? [],
    conditions: initial?.conditions ?? [],
    emergencyName: initial?.emergencyName ?? "",
    emergencyRelation: initial?.emergencyRelation ?? "",
    emergencyPhone: initial?.emergencyPhone ?? "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (key: keyof typeof form) => (value: string | string[]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = profileSchema.safeParse(form);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    onSave(parsed.data);
  }

  const text = (
    key: "fullName" | "dateOfBirth" | "emergencyName" | "emergencyRelation" | "emergencyPhone",
  ) => ({
    id: key,
    value: form[key],
    onChange: (e: { target: { value: string } }) => set(key)(e.target.value),
    ...invalid(key, errors[key]),
  });

  return (
    <form onSubmit={submit} noValidate className="space-y-8">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="fullName" label="Full name" error={errors["fullName"]} className="sm:col-span-2">
          <Input autoComplete="name" {...text("fullName")} />
        </Field>
        <Field
          id="dateOfBirth"
          label="Date of birth"
          error={errors["dateOfBirth"]}
          hint="We use it to work out your age"
          className="sm:col-span-2"
        >
          <Input type="date" autoComplete="bday" {...text("dateOfBirth")} />
        </Field>
        <Field id="gender" label="Gender">
          <OptionSelect
            id="gender"
            value={form.gender}
            onChange={set("gender")}
            options={GENDERS}
          />
        </Field>
        <Field id="bloodGroup" label="Blood group">
          <OptionSelect
            id="bloodGroup"
            value={form.bloodGroup}
            onChange={set("bloodGroup")}
            options={BLOOD_GROUPS}
          />
        </Field>
      </div>
      <div className="grid gap-5">
        <Field id="allergies" label="Allergies">
          <TagInput
            id="allergies"
            value={form.allergies}
            onChange={set("allergies")}
            placeholder="For example, penicillin"
          />
        </Field>
        <Field id="conditions" label="Existing conditions">
          <TagInput
            id="conditions"
            value={form.conditions}
            onChange={set("conditions")}
            placeholder="For example, asthma"
          />
        </Field>
      </div>
      <fieldset className="grid gap-5 sm:grid-cols-2">
        <legend className="mb-4 font-display text-lg font-semibold">Emergency contact</legend>
        <Field id="emergencyName" label="Name" error={errors["emergencyName"]}>
          <Input {...text("emergencyName")} />
        </Field>
        <Field id="emergencyRelation" label="Relationship" error={errors["emergencyRelation"]}>
          <Input {...text("emergencyRelation")} />
        </Field>
        <Field
          id="emergencyPhone"
          label="Phone"
          error={errors["emergencyPhone"]}
          className="sm:col-span-2"
        >
          <Input type="tel" {...text("emergencyPhone")} />
        </Field>
      </fieldset>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" size="lg" disabled={saving}>
          {saving ? "Saving…" : submitLabel}
        </Button>
        {secondary}
      </div>
    </form>
  );
}
