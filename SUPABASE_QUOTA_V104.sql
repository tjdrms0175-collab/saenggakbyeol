-- Run after the existing V38 setup. Retains all existing daily_usage rows.
CREATE TABLE IF NOT EXISTS public.quota_hour_v104 (
  client_id text NOT NULL, hour_start timestamptz NOT NULL, questions integer NOT NULL DEFAULT 0,
  api_calls integer NOT NULL DEFAULT 0, PRIMARY KEY(client_id,hour_start)
);
CREATE TABLE IF NOT EXISTS public.quota_budget_v104 (
  month_start date PRIMARY KEY, reserved_microwon bigint NOT NULL DEFAULT 0
);
ALTER TABLE public.quota_hour_v104 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quota_budget_v104 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.quota_hour_v104,public.quota_budget_v104 FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE ON public.quota_hour_v104,public.quota_budget_v104 TO service_role;
CREATE OR REPLACE FUNCTION public.quota_v104(p_client text,p_action text,p_limits jsonb,p_cost bigint)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE
  d date := (now() AT TIME ZONE 'Asia/Seoul')::date;
  h timestamptz := date_trunc('hour',now());
  w date := date_trunc('week',d::timestamp)::date;
  m date := date_trunc('month',d::timestamp)::date;
  qd bigint; qw bigint; qm bigint; ph bigint; ap bigint; gd bigint; ga bigint;
  qh bigint; gh bigint; ah bigint; usedcost bigint; reason text; result jsonb;
BEGIN
  IF p_client !~ '^ip_[a-f0-9]{64}$' OR p_action NOT IN ('status','hint','photo','answer','api') THEN RAISE EXCEPTION 'Invalid request'; END IF;
  -- Serialize both checking and incrementing all scopes, across server instances.
  PERFORM pg_catalog.pg_advisory_xact_lock(10420261130::bigint);
  SELECT coalesce(sum(question_count) FILTER(WHERE usage_date=d),0),
    coalesce(sum(question_count) FILTER(WHERE usage_date>=w),0),coalesce(sum(question_count) FILTER(WHERE usage_date>=m),0),
    coalesce(sum(photo_count) FILTER(WHERE usage_date=d),0),coalesce(sum(api_request_count) FILTER(WHERE usage_date=d),0)
    INTO qd,qw,qm,ph,ap FROM public.daily_usage WHERE client_id=p_client AND usage_date BETWEEN least(w,m) AND d;
  SELECT coalesce(sum(question_count),0) INTO gd FROM public.daily_usage WHERE client_id='global_public' AND usage_date=d;
  SELECT coalesce(sum(api_request_count),0) INTO ga FROM public.daily_usage WHERE client_id='global_gemini' AND usage_date=d;
  SELECT coalesce(sum(questions),0) INTO qh FROM public.quota_hour_v104 WHERE client_id=p_client AND hour_start=h;
  SELECT coalesce(sum(questions),0) INTO gh FROM public.quota_hour_v104 WHERE client_id='global_public' AND hour_start=h;
  SELECT coalesce(sum(api_calls),0) INTO ah FROM public.quota_hour_v104 WHERE client_id='global_gemini' AND hour_start=h;
  SELECT coalesce(sum(reserved_microwon),0) INTO usedcost FROM public.quota_budget_v104 WHERE month_start=m;
  IF p_action='api' THEN
    IF p_cost<=0 OR usedcost+p_cost>(p_limits->>'budgetWon')::bigint*1000000 THEN reason:='MONTH_BUDGET';
    ELSIF ap >= (p_limits->>'api')::int THEN reason:='USER_API';
    ELSIF ga >= (p_limits->>'globalApi')::int OR ah >= (p_limits->>'apiHour')::int THEN reason:='GLOBAL_API';
    ELSE
      INSERT INTO public.daily_usage AS u(client_id,usage_date,api_request_count) VALUES(p_client,d,1),('global_gemini',d,1)
      ON CONFLICT(client_id,usage_date) DO UPDATE SET api_request_count=u.api_request_count+1,updated_at=now();
      INSERT INTO public.quota_hour_v104 AS u(client_id,hour_start,api_calls) VALUES('global_gemini',h,1) ON CONFLICT(client_id,hour_start) DO UPDATE SET api_calls=u.api_calls+1;
      INSERT INTO public.quota_budget_v104 AS u VALUES(m,p_cost) ON CONFLICT(month_start) DO UPDATE SET reserved_microwon=u.reserved_microwon+p_cost;
      ap:=ap+1;ga:=ga+1;ah:=ah+1;usedcost:=usedcost+p_cost;
    END IF;
  ELSIF p_action<>'status' THEN
    IF qh >= (p_limits->>'hour')::int THEN reason:='USER_HOUR';
    ELSIF qd >= (p_limits->>'day')::int THEN reason:='USER_DAY';
    ELSIF qw >= (p_limits->>'week')::int THEN reason:='USER_WEEK';
    ELSIF qm >= (p_limits->>'month')::int THEN reason:='USER_MONTH';
    ELSIF p_action='photo' AND ph >= (p_limits->>'photo')::int THEN reason:='USER_PHOTO';
    ELSIF ap >= (p_limits->>'api')::int THEN reason:='USER_API';
    ELSIF gh >= (p_limits->>'globalHour')::int OR gd >= (p_limits->>'globalDay')::int THEN reason:='GLOBAL_QUESTION';
    ELSIF ga >= (p_limits->>'globalApi')::int OR ah >= (p_limits->>'apiHour')::int THEN reason:='GLOBAL_API';
    ELSIF p_cost<=0 OR usedcost+p_cost>(p_limits->>'budgetWon')::bigint*1000000 THEN reason:='MONTH_BUDGET';
    ELSE
      INSERT INTO public.daily_usage AS u(client_id,usage_date,question_count,photo_count,hint_count)
        VALUES(p_client,d,1,CASE WHEN p_action='photo' THEN 1 ELSE 0 END,CASE WHEN p_action='hint' THEN 1 ELSE 0 END),('global_public',d,1,0,0)
      ON CONFLICT(client_id,usage_date) DO UPDATE SET question_count=u.question_count+1,photo_count=u.photo_count+excluded.photo_count,hint_count=u.hint_count+excluded.hint_count,updated_at=now();
      INSERT INTO public.quota_hour_v104 AS u(client_id,hour_start,questions) VALUES(p_client,h,1),('global_public',h,1) ON CONFLICT(client_id,hour_start) DO UPDATE SET questions=u.questions+1;
      qh:=qh+1;qd:=qd+1;qw:=qw+1;qm:=qm+1;gh:=gh+1;gd:=gd+1;IF p_action='photo' THEN ph:=ph+1; END IF;
    END IF;
  END IF;
  result:=jsonb_build_object('hourRemaining',greatest(0,(p_limits->>'hour')::int-qh),'dayRemaining',greatest(0,(p_limits->>'day')::int-qd),
    'weekRemaining',greatest(0,(p_limits->>'week')::int-qw),'monthRemaining',greatest(0,(p_limits->>'month')::int-qm),
    'photoRemaining',greatest(0,(p_limits->>'photo')::int-ph),'apiRemaining',greatest(0,(p_limits->>'api')::int-ap),'adsEnabled',false);
  RETURN jsonb_build_object('ok',reason IS NULL,'code',reason,'usage',result);
END; $$;
REVOKE ALL ON FUNCTION public.quota_v104(text,text,jsonb,bigint) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.quota_v104(text,text,jsonb,bigint) TO service_role;
