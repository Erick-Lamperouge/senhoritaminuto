-- Private daily counters. Apply in a transaction with the code list from audience.mjs.
CREATE SCHEMA IF NOT EXISTS audience;
REVOKE ALL ON SCHEMA audience FROM PUBLIC;
CREATE TABLE IF NOT EXISTS audience.codes (
  code text NOT NULL CHECK (code ~ '^(portal|util|orif|futebolando)\.medir-[a-z0-9-]{1,62}$'),
  language text NOT NULL CHECK (language IN ('pt','en')),
  action text NOT NULL,
  page text NOT NULL CHECK (page ~ '^(portal|util|orif|futebolando)\.[a-z0-9-]{1,68}$'),
  event text NOT NULL,
  format text NOT NULL,
  PRIMARY KEY (code,language,action),
  CHECK ((action='open' AND event='abertura' AND format='') OR
         (action='feature' AND event='uso' AND format='' AND page LIKE 'util.%') OR
         (action='result' AND event='conclusao' AND format ~ '^[a-z0-9-]{1,24}$' AND page LIKE 'util.%'))
);
CREATE TABLE IF NOT EXISTS audience.totals (
  day date NOT NULL,
  code text NOT NULL, language text NOT NULL, action text NOT NULL,
  total integer NOT NULL CHECK (total BETWEEN 1 AND 10000),
  PRIMARY KEY (day,code,language,action),
  FOREIGN KEY (code,language,action) REFERENCES audience.codes(code,language,action)
);
REVOKE ALL ON ALL TABLES IN SCHEMA audience FROM PUBLIC;

CREATE OR REPLACE FUNCTION audience.registrar(p text, l text, c text) RETURNS boolean
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, pg_temp AS $$
BEGIN
  -- Check the deployed transport and catalog without counting a synthetic visit.
  IF p='portal.medir-estado' AND l='pt' AND c='open' THEN
    RETURN EXISTS (SELECT 1 FROM audience.codes
      WHERE code='util.medir-converter-docx-pdf' AND language='pt' AND action='result');
  END IF;
  INSERT INTO audience.totals AS t(day,code,language,action,total)
    SELECT (CURRENT_TIMESTAMP AT TIME ZONE 'America/Sao_Paulo')::date,code,language,action,1
    FROM audience.codes WHERE code=p AND language=l AND action=c
    ON CONFLICT (day,code,language,action) DO UPDATE SET total=t.total+1 WHERE t.total<10000;
  RETURN FOUND;
END;
$$;
REVOKE ALL ON FUNCTION audience.registrar(text,text,text) FROM PUBLIC;

CREATE OR REPLACE VIEW public.audiencia_diaria AS
  SELECT day AS dia, page AS pagina, language AS idioma,
         SUM(CASE WHEN event='abertura' THEN total ELSE 0 END) AS aberturas,
         SUM(CASE WHEN event='uso' THEN total ELSE 0 END) AS usos,
         SUM(CASE WHEN event='conclusao' THEN total ELSE 0 END) AS conclusoes
  FROM audience.totals JOIN audience.codes USING(code,language,action)
  GROUP BY day,page,language ORDER BY day DESC,aberturas DESC,page,language;
CREATE OR REPLACE VIEW public.conversoes_diarias AS
  SELECT day AS dia,page AS pagina,language AS idioma,format AS operacao,total
  FROM audience.totals JOIN audience.codes USING(code,language,action)
  WHERE event='conclusao' ORDER BY day DESC,total DESC,page,language,format;
CREATE OR REPLACE VIEW public.audiencia_7_dias AS
  SELECT pagina,idioma,SUM(aberturas) AS aberturas,SUM(usos) AS usos,SUM(conclusoes) AS conclusoes
  FROM public.audiencia_diaria WHERE dia >= (CURRENT_TIMESTAMP AT TIME ZONE 'America/Sao_Paulo')::date - 6
  GROUP BY pagina,idioma ORDER BY aberturas DESC,usos DESC,pagina,idioma;
REVOKE ALL ON public.audiencia_diaria,public.conversoes_diarias,public.audiencia_7_dias FROM PUBLIC;
