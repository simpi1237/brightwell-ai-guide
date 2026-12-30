DROP POLICY "Anyone can send a message" ON public.contact_messages;
REVOKE ALL ON public.contact_messages FROM anon, authenticated;