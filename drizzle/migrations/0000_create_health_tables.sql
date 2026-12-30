CREATE TABLE public.profiles (
  user_id uuid PRIMARY KEY,
  full_name text NOT NULL DEFAULT '' CHECK (char_length(full_name) <= 120),
  date_of_birth date,
  gender text CHECK (char_length(gender) <= 40),
  blood_group text CHECK (blood_group IN ('A+','A-','B+','B-','AB+','AB-','O+','O-','Unknown')),
  allergies text[] NOT NULL DEFAULT '{}',
  conditions text[] NOT NULL DEFAULT '{}',
  emergency_name text CHECK (char_length(emergency_name) <= 120),
  emergency_relation text CHECK (char_length(emergency_relation) <= 60),
  emergency_phone text CHECK (char_length(emergency_phone) <= 40),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.health_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
  category text NOT NULL CHECK (category IN ('diagnosis','surgery','vaccination','injury','other')),
  event_date date NOT NULL,
  notes text CHECK (char_length(notes) <= 1000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.health_events (user_id, event_date DESC);

CREATE TABLE public.appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  specialty text NOT NULL CHECK (char_length(specialty) BETWEEN 1 AND 80),
  visit_type text NOT NULL CHECK (visit_type IN ('in_person','video')),
  starts_at timestamptz NOT NULL,
  reason text CHECK (char_length(reason) <= 500),
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.appointments (user_id, starts_at);
CREATE UNIQUE INDEX appointments_one_per_slot ON public.appointments (user_id, starts_at) WHERE status = 'scheduled';

CREATE FUNCTION public.check_appointment_time() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.status = 'scheduled' AND (TG_OP = 'INSERT' OR NEW.starts_at IS DISTINCT FROM OLD.starts_at OR NEW.status IS DISTINCT FROM OLD.status)
     AND NEW.starts_at <= now() THEN
    RAISE EXCEPTION 'APPOINTMENT_IN_PAST';
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER appointments_time BEFORE INSERT OR UPDATE ON public.appointments FOR EACH ROW EXECUTE FUNCTION public.check_appointment_time();

CREATE TABLE public.prescriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  medication text NOT NULL CHECK (char_length(medication) BETWEEN 1 AND 160),
  dosage text NOT NULL CHECK (char_length(dosage) BETWEEN 1 AND 80),
  frequency text NOT NULL CHECK (char_length(frequency) BETWEEN 1 AND 120),
  prescriber text CHECK (char_length(prescriber) <= 120),
  start_date date NOT NULL,
  end_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_date IS NULL OR end_date >= start_date)
);
CREATE INDEX ON public.prescriptions (user_id, start_date DESC);

CREATE TABLE public.medical_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
  category text NOT NULL CHECK (category IN ('lab','imaging','visit','prescription','other')),
  record_date date NOT NULL,
  provider text CHECK (char_length(provider) <= 120),
  file_path text NOT NULL CHECK (char_length(file_path) <= 400),
  file_name text NOT NULL CHECK (char_length(file_name) <= 255),
  file_size bigint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.medical_records (user_id, record_date DESC);

CREATE TABLE public.symptom_assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  symptoms text[] NOT NULL DEFAULT '{}',
  input jsonb NOT NULL,
  urgency text NOT NULL CHECK (urgency IN ('low','moderate','high')),
  result jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.symptom_assessments (user_id, created_at DESC);

CREATE TABLE public.chat_threads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  title text NOT NULL DEFAULT 'New conversation' CHECK (char_length(title) <= 120),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.chat_threads (user_id, updated_at DESC);

CREATE TABLE public.chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  thread_id uuid NOT NULL REFERENCES public.chat_threads(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user','assistant')),
  content text NOT NULL CHECK (char_length(content) <= 40000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.chat_messages (thread_id, created_at);
CREATE INDEX ON public.chat_messages (user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles, public.health_events, public.appointments, public.prescriptions, public.medical_records, public.symptom_assessments, public.chat_threads, public.chat_messages TO authenticated;
GRANT ALL ON public.profiles, public.health_events, public.appointments, public.prescriptions, public.medical_records, public.symptom_assessments, public.chat_threads, public.chat_messages TO service_role;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.health_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medical_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.symptom_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Own profile" ON public.profiles FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Own health events" ON public.health_events FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Own appointments" ON public.appointments FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Own prescriptions" ON public.prescriptions FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Own medical records" ON public.medical_records FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id AND file_path LIKE (select auth.uid())::text || '/%');
CREATE POLICY "Own assessments" ON public.symptom_assessments FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Own chat threads" ON public.chat_threads FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Own chat messages" ON public.chat_messages FOR ALL TO authenticated USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id AND thread_id IN (select id from public.chat_threads where user_id = (select auth.uid())));

CREATE TABLE public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  email text NOT NULL CHECK (char_length(email) BETWEEN 3 AND 255),
  message text NOT NULL CHECK (char_length(message) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT INSERT ON public.contact_messages TO anon, authenticated;
GRANT ALL ON public.contact_messages TO service_role;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can send a message" ON public.contact_messages FOR INSERT TO anon, authenticated WITH CHECK (char_length(message) > 0);

CREATE POLICY "Own report files read" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'medical-reports' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "Own report files add" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'medical-reports' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "Own report files delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'medical-reports' AND (storage.foldername(name))[1] = (select auth.uid())::text);