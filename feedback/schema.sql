-- Apply to the separate feedback database. No event log or contact fields.
BEGIN;
CREATE SCHEMA IF NOT EXISTS feedback;
REVOKE ALL ON SCHEMA feedback FROM PUBLIC;
CREATE TABLE IF NOT EXISTS feedback.pages (
  page text PRIMARY KEY CHECK (page ~ '^(portal|util|futebolando|orif)\.[a-z0-9-]{1,68}$'),
  options text[] NOT NULL
);
CREATE TABLE IF NOT EXISTS feedback.totals (
  day date NOT NULL,
  page text NOT NULL REFERENCES feedback.pages(page),
  language text NOT NULL CHECK (language IN ('pt', 'en')),
  choice text NOT NULL,
  total integer NOT NULL CHECK(total BETWEEN 1 AND 5000),
  PRIMARY KEY (day, page, language, choice)
);
REVOKE ALL ON ALL TABLES IN SCHEMA feedback FROM PUBLIC;
CREATE OR REPLACE FUNCTION feedback.registrar(p text, l text, c text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
BEGIN
  -- The existing write-only transport accepts just three bounded codes.
  -- The reserved namespace can never fall through into the feedback counters.
  IF p LIKE '%.medir-%' THEN
    IF to_regprocedure('audience.registrar(text,text,text)') IS NULL THEN RETURN false; END IF;
    RETURN audience.registrar(p,l,c);
  END IF;
  IF l IS NULL OR l NOT IN ('pt','en') OR NOT EXISTS (
    SELECT 1 FROM feedback.pages WHERE page=p AND c=ANY(options)
  ) THEN RETURN false; END IF;
  INSERT INTO feedback.totals AS t(day,page,language,choice,total)
  VALUES ((CURRENT_TIMESTAMP AT TIME ZONE 'America/Sao_Paulo')::date,p,l,c,1)
  ON CONFLICT (day,page,language,choice)
  DO UPDATE SET total=t.total+1 WHERE t.total < 5000;
  RETURN FOUND;
END;
$$;
REVOKE ALL ON FUNCTION feedback.registrar(text,text,text) FROM PUBLIC;
CREATE OR REPLACE VIEW public.avaliacoes AS
  SELECT day AS dia, page AS pagina, language AS idioma, choice AS resposta, total
  FROM feedback.totals ORDER BY day DESC, page, language, total DESC;
REVOKE ALL ON public.avaliacoes FROM PUBLIC;
COMMIT;
