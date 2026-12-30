import { useMutation } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Send } from "lucide-react";
import { useState, type FormEvent } from "react";

import { Field, invalid } from "@/components/health-ui";
import { PublicPage } from "@/components/public-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { contactSchema } from "@/lib/contact";
import { sendContactMessage } from "@/lib/contact.functions";
import { fieldErrors } from "@/lib/form-errors";
import { pageMeta } from "@/lib/page-meta";

export const Route = createFileRoute("/contact")({
  head: () => pageMeta("Contact", "Send a message to the Healthcare AI+ team."),
  component: Contact,
});

const EMPTY = { name: "", email: "", message: "", trap: "" };

function Contact() {
  const send = useServerFn(sendContactMessage);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const mutation = useMutation({
    mutationFn: async (data: typeof EMPTY) => {
      const result = await send({ data });
      if (!result.ok) throw new Error("not saved");
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = contactSchema.safeParse(form);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    mutation.mutate(parsed.data);
  }

  const set = (key: keyof typeof EMPTY) => (event: { target: { value: string } }) =>
    setForm((prev) => ({ ...prev, [key]: event.target.value }));

  return (
    <PublicPage
      title="Contact us"
      intro="Questions, feedback or a data request? Please leave out medical details."
    >
      {mutation.isSuccess ? (
        <div role="status" className="rise-in rounded-2xl bg-low p-8 text-low-ink">
          <CheckCircle2 className="size-8" aria-hidden="true" />
          <h2 className="mt-4 text-2xl font-semibold">Message sent</h2>
          <p className="mt-1">Thanks, {form.name}. We have your message.</p>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="max-w-xl space-y-5">
          <Field id="name" label="Name" error={errors["name"]}>
            <Input
              id="name"
              autoComplete="name"
              value={form.name}
              onChange={set("name")}
              {...invalid("name", errors["name"])}
            />
          </Field>
          <Field id="email" label="Email" error={errors["email"]}>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={set("email")}
              {...invalid("email", errors["email"])}
            />
          </Field>
          <Field id="message" label="Message" error={errors["message"]}>
            <Textarea
              id="message"
              rows={6}
              value={form.message}
              onChange={set("message")}
              {...invalid("message", errors["message"])}
            />
          </Field>
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="hidden"
            value={form.trap}
            onChange={set("trap")}
          />
          {mutation.isError && (
            <p role="alert" className="text-sm font-medium text-destructive">
              Your message wasn’t sent. Please try again.
            </p>
          )}
          <Button type="submit" size="lg" disabled={mutation.isPending}>
            <Send /> {mutation.isPending ? "Sending…" : "Send message"}
          </Button>
        </form>
      )}
    </PublicPage>
  );
}
