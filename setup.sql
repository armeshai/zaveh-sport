BEGIN;
CREATE TABLE public.event_state (id boolean PRIMARY KEY DEFAULT true CHECK(id), is_open boolean NOT NULL DEFAULT false, drawn boolean NOT NULL DEFAULT false);
INSERT INTO public.event_state DEFAULT VALUES;
ALTER TABLE public.event_state ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.event_state FROM anon, authenticated;
CREATE FUNCTION public.guard_registration() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF NOT (SELECT is_open FROM public.event_state WHERE id=true FOR SHARE) THEN RAISE EXCEPTION 'registration closed'; END IF;
 RETURN NEW;
END;$$;
CREATE TRIGGER guard_registration BEFORE INSERT ON public.participants FOR EACH ROW EXECUTE FUNCTION public.guard_registration();
CREATE FUNCTION public.event_admin(p_action text,p_count integer) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE s public.event_state%ROWTYPE; n bigint; w jsonb;
BEGIN
 SELECT * INTO s FROM public.event_state WHERE id=true FOR UPDATE;
 SELECT count(*) INTO n FROM public.participants;
 IF p_action='open' AND NOT s.drawn THEN UPDATE public.event_state SET is_open=true;
 ELSIF p_action='close' THEN UPDATE public.event_state SET is_open=false;
 ELSIF p_action='draw' THEN
 IF s.is_open OR s.drawn OR p_count IS NULL OR p_count<1 OR p_count>100 OR p_count>n THEN RETURN jsonb_build_object('message','ابتدا ثبت‌نام را ببندید؛ تعداد جوایز را بررسی کنید. قرعه‌کشی فقط یک بار ممکن است.'); END IF;
 UPDATE public.participants SET is_winner=true WHERE id IN (SELECT id FROM public.participants ORDER BY random() LIMIT p_count);
 UPDATE public.event_state SET drawn=true;
 END IF;
 SELECT * INTO s FROM public.event_state WHERE id=true;
 SELECT coalesce(jsonb_agg(jsonb_build_object('name',first_name||' '||last_name,'code',left(national_code,3)||'****'||right(national_code,3))),'[]'::jsonb) INTO w FROM public.participants WHERE is_winner;
 RETURN jsonb_build_object('total',n,'open',s.is_open,'winners',w);
END;$$;
REVOKE ALL ON FUNCTION public.event_admin(text,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.event_admin(text,integer) TO service_role;
COMMIT;
