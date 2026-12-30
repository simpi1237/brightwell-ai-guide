import { createFileRoute } from "@tanstack/react-router";
import { format, parseISO, subDays } from "date-fns";
import {
  Download,
  Eye,
  FileText,
  FileUp,
  LockKeyhole,
  Pill,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { ConfirmButton } from "@/components/confirm-button";
import { EmptyState, Field, invalid, Loaded, PageHeader } from "@/components/health-ui";
import { OptionSelect } from "@/components/option-select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { errorText, useHealth, useHealthAction } from "@/hooks/use-health";
import { fieldErrors } from "@/lib/form-errors";
import { pageMeta } from "@/lib/page-meta";
import { cn } from "@/lib/utils";
import { useServices } from "@/services/context";
import type { MedicalRecord, Prescription, RecordCategory } from "@/services/types";

export const Route = createFileRoute("/$space/records")({
  validateSearch: z.object({
    tab: z.string().optional(),
    category: z.string().optional(),
    period: z.string().optional(),
    upload: z.boolean().optional(),
  }),
  head: () => pageMeta("Medical records", "Your reports and prescriptions.", { index: false }),
  component: Records,
});

const CATEGORIES: { value: RecordCategory; label: string }[] = [
  { value: "lab", label: "Lab report" },
  { value: "imaging", label: "Imaging" },
  { value: "visit", label: "Visit summary" },
  { value: "prescription", label: "Prescription" },
  { value: "other", label: "Other" },
];
const categoryLabel = (value: RecordCategory) =>
  CATEGORIES.find((c) => c.value === value)?.label ?? "Other";

const PERIODS = [
  { value: "all", label: "Any date" },
  { value: "30", label: "Last 30 days" },
  { value: "180", label: "Last 6 months" },
  { value: "365", label: "Last year" },
];

const today = () => format(new Date(), "yyyy-MM-dd");
const prettyDate = (date: string) => format(parseISO(date), "d MMM yyyy");

function Records() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const tab = ["labs", "prescriptions"].includes(search.tab ?? "") ? search.tab! : "reports";
  const [adding, setAdding] = useState(false);

  return (
    <>
      <PageHeader
        title="Medical records"
        description="Reports, lab results and prescriptions in one place."
        action={
          <Button
            size="lg"
            onClick={() =>
              tab === "prescriptions"
                ? setAdding(true)
                : void navigate({ to: ".", search: (prev) => ({ ...prev, upload: true }) })
            }
          >
            {tab === "prescriptions" ? <Plus /> : <FileUp />}
            {tab === "prescriptions" ? "Add prescription" : "Upload report"}
          </Button>
        }
      />
      <Tabs
        value={tab}
        onValueChange={(value) =>
          void navigate({ to: ".", search: value === "reports" ? {} : { tab: value } })
        }
      >
        <TabsList className="h-auto rounded-xl p-1">
          <TabsTrigger value="reports" className="rounded-lg px-3 py-2 sm:px-4">
            All reports
          </TabsTrigger>
          <TabsTrigger value="labs" className="rounded-lg px-3 py-2 sm:px-4">
            Lab reports
          </TabsTrigger>
          <TabsTrigger value="prescriptions" className="rounded-lg px-3 py-2 sm:px-4">
            Prescriptions
          </TabsTrigger>
        </TabsList>
        <TabsContent value="reports" className="mt-6">
          <Reports />
        </TabsContent>
        <TabsContent value="labs" className="mt-6">
          <Reports only="lab" />
        </TabsContent>
        <TabsContent value="prescriptions" className="mt-6">
          <Prescriptions />
        </TabsContent>
      </Tabs>
      <p className="mt-8 flex gap-2 text-sm text-muted-foreground">
        <LockKeyhole className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        Only your account can open these files. They have no public link and aren’t sent to the AI.
      </p>
      <UploadDialog
        open={search.upload ?? false}
        onClose={() =>
          void navigate({
            to: ".",
            search: ({ upload: _upload, ...rest }) => rest,
            replace: true,
          })
        }
      />
      <PrescriptionDialog open={adding} onClose={() => setAdding(false)} />
    </>
  );
}

function Reports({ only }: { only?: RecordCategory }) {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const records = useHealth("records");
  const [viewing, setViewing] = useState<MedicalRecord | null>(null);
  const category = only ?? search.category ?? "all";
  const period = search.period ?? "all";

  return (
    <>
      <div className="mb-5 grid gap-3 sm:flex">
        {!only && (
          <div className="sm:w-48">
            <OptionSelect
              id="category-filter"
              label="Filter by category"
              value={category}
              onChange={(value) =>
                void navigate({ to: ".", search: (prev) => ({ ...prev, category: value }) })
              }
              options={[{ value: "all", label: "All categories" }, ...CATEGORIES]}
            />
          </div>
        )}
        <div className="sm:w-48">
          <OptionSelect
            id="period-filter"
            label="Filter by date"
            value={period}
            onChange={(value) =>
              void navigate({ to: ".", search: (prev) => ({ ...prev, period: value }) })
            }
            options={PERIODS}
          />
        </div>
      </div>
      <Loaded query={records}>
        {(data) => {
          const days = Number(period);
          const since = days ? format(subDays(new Date(), days), "yyyy-MM-dd") : "";
          const shown = data.filter(
            (r) => (category === "all" || r.category === category) && r.recordDate >= since,
          );
          if (shown.length === 0)
            return (
              <EmptyState
                icon={FileText}
                title={data.length === 0 ? "No reports yet" : "No reports match"}
              >
                {data.length === 0
                  ? "Upload a PDF or a photo of a report to keep it here."
                  : "Try another category or date."}
              </EmptyState>
            );
          return (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {shown.map((r) => (
                <ReportCard key={r.id} record={r} onView={() => setViewing(r)} />
              ))}
            </ul>
          );
        }}
      </Loaded>
      <Viewer record={viewing} onClose={() => setViewing(null)} />
    </>
  );
}

const fileSize = (bytes: number) =>
  bytes < 1_000_000
    ? `${Math.max(1, Math.round(bytes / 1000))} KB`
    : `${(bytes / 1_000_000).toFixed(1)} MB`;

function saveFile(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function ReportCard({ record, onView }: { record: MedicalRecord; onView: () => void }) {
  const { services } = useServices();
  const [downloading, setDownloading] = useState(false);
  const remove = useHealthAction((s, id: string) => s.records.remove(id), {
    refresh: ["records"],
    success: "Report deleted",
  });

  async function download() {
    setDownloading(true);
    try {
      saveFile(await services.records.openFile(record.id), record.fileName);
    } catch (error) {
      toast.error(errorText(error));
    } finally {
      setDownloading(false);
    }
  }

  return (
    <li className="flex flex-col overflow-hidden rounded-2xl border bg-card shadow-card transition-transform duration-300 hover:-translate-y-0.5">
      <div className="wash flex h-24 items-end justify-between p-4">
        <FileText className="size-10 text-primary" strokeWidth={1.4} aria-hidden="true" />
        <span className="rounded-full bg-card px-2.5 py-1 text-xs font-semibold">
          {categoryLabel(record.category)}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-semibold">{record.title}</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          {prettyDate(record.recordDate)}
          {record.provider && `, ${record.provider}`}
        </p>
        <p className="mt-1 truncate text-sm text-muted-foreground">
          {record.fileName} ({fileSize(record.fileSize)})
        </p>
        <div className="mt-auto flex items-center gap-2 pt-4">
          <Button size="sm" onClick={onView}>
            <Eye /> View
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={downloading}
            onClick={() => void download()}
          >
            <Download /> {downloading ? "Saving…" : "Download"}
          </Button>
          <ConfirmButton
            trigger={
              <Button
                size="icon-sm"
                variant="ghost"
                className="ml-auto text-muted-foreground"
                aria-label={`Delete ${record.title}`}
              >
                <Trash2 />
              </Button>
            }
            title="Delete this report?"
            description="The file is removed for good. Download it first if you still need it."
            confirm="Delete report"
            onConfirm={() => remove.mutate(record.id)}
          />
        </div>
      </div>
    </li>
  );
}

function Viewer({ record, onClose }: { record: MedicalRecord | null; onClose: () => void }) {
  const { services } = useServices();
  const [file, setFile] = useState<{ url: string; type: string } | null>(null);
  const [error, setError] = useState<string>();
  const id = record?.id;

  useEffect(() => {
    if (!id) return;
    let url: string | undefined;
    let active = true;
    services.records.openFile(id).then(
      (blob) => {
        if (!active) return;
        url = URL.createObjectURL(blob);
        setFile({ url, type: blob.type });
      },
      (reason: unknown) => active && setError(errorText(reason)),
    );
    return () => {
      active = false;
      setFile(null);
      setError(undefined);
      if (url) URL.revokeObjectURL(url);
    };
  }, [id, services]);

  return (
    <Dialog open={record !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex h-[88dvh] max-w-4xl flex-col">
        <DialogHeader>
          <DialogTitle className="pr-8">{record?.title}</DialogTitle>
          <DialogDescription>
            {file ? (
              <a
                href={file.url}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-primary underline underline-offset-4"
              >
                Open in a new tab
              </a>
            ) : (
              (error ?? "Opening your report…")
            )}
          </DialogDescription>
        </DialogHeader>
        {file &&
          (file.type.startsWith("image/") ? (
            <div className="min-h-0 flex-1 overflow-auto rounded-xl bg-muted">
              <img src={file.url} alt={record?.title ?? "Report"} className="mx-auto max-w-full" />
            </div>
          ) : (
            <iframe
              src={file.url}
              title={record?.title ?? "Report"}
              className="min-h-0 w-full flex-1 rounded-xl border"
            />
          ))}
      </DialogContent>
    </Dialog>
  );
}

const MAX_FILE = 10 * 1024 * 1024;
const FILE_TYPES = ["application/pdf", "image/png", "image/jpeg"];

const uploadSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Give the report a name")
    .max(160, "Keep this under 160 characters"),
  category: z.enum(["lab", "imaging", "visit", "prescription", "other"], "Choose a category"),
  recordDate: z
    .string()
    .min(1, "Enter the report date")
    .refine((v) => v <= today(), "The report date can’t be in the future"),
  provider: z
    .string()
    .trim()
    .max(120, "Keep this under 120 characters")
    .transform((v) => v || null),
});

function UploadDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Upload a report</DialogTitle>
          <DialogDescription>PDF, PNG or JPG, up to 10 MB.</DialogDescription>
        </DialogHeader>
        <UploadForm onDone={onClose} />
      </DialogContent>
    </Dialog>
  );
}

function UploadForm({ onDone }: { onDone: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [form, setForm] = useState({ title: "", category: "", recordDate: today(), provider: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const upload = useHealthAction(
    (s, input: { file: File; details: z.output<typeof uploadSchema> }) =>
      s.records.upload(input.file, input.details),
    { refresh: ["records"], success: "Report saved" },
  );

  function pick(next: File | undefined) {
    if (!next) return;
    const problem = !FILE_TYPES.includes(next.type)
      ? "Choose a PDF, PNG or JPG file"
      : next.size > MAX_FILE
        ? "This file is over 10 MB"
        : undefined;
    setErrors((prev) => ({ ...prev, file: problem ?? "" }));
    if (problem) return setFile(null);
    setFile(next);
    setForm((prev) => ({
      ...prev,
      title: prev.title || next.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "),
    }));
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = uploadSchema.safeParse(form);
    if (!parsed.success || !file) {
      setErrors({
        ...(parsed.success ? {} : fieldErrors(parsed.error)),
        ...(file ? {} : { file: errors["file"] || "Choose a file" }),
      });
      return;
    }
    upload.mutate({ file, details: parsed.data }, { onSuccess: onDone });
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <div>
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            pick(e.dataTransfer.files[0]);
          }}
          className={cn(
            "flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed p-7 text-center transition-colors focus-within:ring-3 focus-within:ring-ring/50 hover:bg-accent",
            dragging && "border-primary bg-accent",
          )}
        >
          <Upload className="size-7 text-primary" strokeWidth={1.6} aria-hidden="true" />
          <span className="mt-2 font-semibold break-all">
            {file ? file.name : "Choose a file or drop it here"}
          </span>
          {file && <span className="text-sm text-muted-foreground">{fileSize(file.size)}</span>}
          <input
            type="file"
            aria-label="Report file"
            accept={FILE_TYPES.join(",")}
            className="sr-only"
            onChange={(e) => pick(e.target.files?.[0])}
          />
        </label>
        {errors["file"] && (
          <p role="alert" className="mt-2 text-sm font-medium text-destructive">
            {errors["file"]}
          </p>
        )}
      </div>
      <Field id="title" label="Report name" error={errors["title"]}>
        <Input
          id="title"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          {...invalid("title", errors["title"])}
        />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="category" label="Category" error={errors["category"]}>
          <OptionSelect
            id="category"
            value={form.category}
            onChange={(category) => setForm({ ...form, category })}
            options={CATEGORIES}
            error={errors["category"]}
          />
        </Field>
        <Field id="recordDate" label="Report date" error={errors["recordDate"]}>
          <Input
            id="recordDate"
            type="date"
            max={today()}
            value={form.recordDate}
            onChange={(e) => setForm({ ...form, recordDate: e.target.value })}
            {...invalid("recordDate", errors["recordDate"])}
          />
        </Field>
      </div>
      <Field id="provider" label="Clinic or lab (optional)" error={errors["provider"]}>
        <Input
          id="provider"
          value={form.provider}
          onChange={(e) => setForm({ ...form, provider: e.target.value })}
        />
      </Field>
      <Button type="submit" size="lg" className="w-full" disabled={upload.isPending}>
        {upload.isPending ? "Uploading…" : "Save report"}
      </Button>
    </form>
  );
}

function Prescriptions() {
  const prescriptions = useHealth("prescriptions");
  const remove = useHealthAction((s, id: string) => s.records.removePrescription(id), {
    refresh: ["prescriptions"],
    success: "Prescription removed",
  });
  return (
    <Loaded query={prescriptions}>
      {(data) =>
        data.length === 0 ? (
          <EmptyState icon={Pill} title="No prescriptions yet">
            Add what you take now or took before, so it’s ready for your next visit.
          </EmptyState>
        ) : (
          <ul className="divide-y rounded-2xl border bg-card px-5 shadow-card">
            {data.map((p) => {
              const active = !p.endDate || p.endDate >= today();
              return (
                <li key={p.id} className="flex items-center gap-4 py-4">
                  <Pill
                    className="hidden size-10 shrink-0 rounded-xl bg-lilac p-2.5 text-lilac-ink sm:block"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                      {p.medication} <span className="font-normal">{p.dosage}</span>
                    </p>
                    <p className="text-sm">{p.frequency}</p>
                    <p className="text-sm text-muted-foreground">
                      {prettyDate(p.startDate)} to {p.endDate ? prettyDate(p.endDate) : "now"}
                      {p.prescriber && `, ${p.prescriber}`}
                    </p>
                  </div>
                  <Badge variant={active ? "secondary" : "outline"}>
                    {active ? "Active" : "Ended"}
                  </Badge>
                  <ConfirmButton
                    trigger={
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        className="text-muted-foreground"
                        aria-label={`Remove ${p.medication}`}
                      >
                        <Trash2 />
                      </Button>
                    }
                    title={`Remove ${p.medication} from your list?`}
                    description="This only changes your list here, not what your doctor prescribed."
                    confirm="Remove"
                    onConfirm={() => remove.mutate(p.id)}
                  />
                </li>
              );
            })}
          </ul>
        )
      }
    </Loaded>
  );
}

const prescriptionSchema = z
  .object({
    medication: z.string().trim().min(1, "Enter the medicine name").max(160),
    dosage: z.string().trim().min(1, "Enter the dosage").max(80),
    frequency: z.string().trim().min(1, "Enter how often you take it").max(120),
    prescriber: z
      .string()
      .trim()
      .max(120)
      .transform((v) => v || null),
    startDate: z.string().min(1, "Enter a start date"),
    endDate: z.string().transform((v) => v || null),
  })
  .refine((v) => !v.endDate || v.endDate >= v.startDate, {
    message: "The end date can’t be before the start date",
    path: ["endDate"],
  });

function PrescriptionDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add a prescription</DialogTitle>
          <DialogDescription>Copy the details from the label.</DialogDescription>
        </DialogHeader>
        <PrescriptionForm onDone={onClose} />
      </DialogContent>
    </Dialog>
  );
}

function PrescriptionForm({ onDone }: { onDone: () => void }) {
  const [form, setForm] = useState({
    medication: "",
    dosage: "",
    frequency: "",
    prescriber: "",
    startDate: today(),
    endDate: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const add = useHealthAction(
    (s, input: Omit<Prescription, "id" | "createdAt">) => s.records.addPrescription(input),
    { refresh: ["prescriptions"], success: "Prescription added" },
  );

  function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = prescriptionSchema.safeParse(form);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    add.mutate(parsed.data, { onSuccess: onDone });
  }

  const input = (key: keyof typeof form) => ({
    id: key,
    value: form[key],
    onChange: (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value }),
    ...invalid(key, errors[key]),
  });

  return (
    <form onSubmit={submit} noValidate className="grid gap-5 sm:grid-cols-2">
      <Field id="medication" label="Medicine" error={errors["medication"]}>
        <Input {...input("medication")} />
      </Field>
      <Field id="dosage" label="Dosage" error={errors["dosage"]}>
        <Input placeholder="10 mg" {...input("dosage")} />
      </Field>
      <Field id="frequency" label="How often" error={errors["frequency"]} className="sm:col-span-2">
        <Input placeholder="Once a day, morning" {...input("frequency")} />
      </Field>
      <Field
        id="prescriber"
        label="Prescribed by (optional)"
        error={errors["prescriber"]}
        className="sm:col-span-2"
      >
        <Input {...input("prescriber")} />
      </Field>
      <Field id="startDate" label="Start date" error={errors["startDate"]}>
        <Input type="date" {...input("startDate")} />
      </Field>
      <Field id="endDate" label="End date (optional)" error={errors["endDate"]}>
        <Input type="date" {...input("endDate")} />
      </Field>
      <Button type="submit" size="lg" className="sm:col-span-2" disabled={add.isPending}>
        {add.isPending ? "Saving…" : "Add prescription"}
      </Button>
    </form>
  );
}
