-- Submitted briefs from the last 28 complete Swedish calendar days.
-- Counts offers received as of query time, even if subsequently declined or withdrawn.
WITH period AS (
  SELECT (now() AT TIME ZONE 'Europe/Stockholm')::date AS end_date
), briefs AS (
  SELECT p.id,
    a.first_touch->>'landing_path' AS landing_path,
    EXISTS (SELECT 1 FROM public.offers o WHERE o.project_id = p.id) AS received_offer
  FROM public.projects p
  CROSS JOIN period
  LEFT JOIN public.project_attribution a ON a.project_id = p.id
  WHERE p.status <> 'draft'
    AND p.created_at >= ((period.end_date - 28)::timestamp AT TIME ZONE 'Europe/Stockholm')
    AND p.created_at < (period.end_date::timestamp AT TIME ZONE 'Europe/Stockholm')
)
SELECT
  count(*) AS all_submitted_briefs,
  count(nullif(landing_path, '')) AS briefs_with_known_landing_page,
  count(*) FILTER (WHERE rtrim(landing_path, '/') = '/seo/pris') AS seo_price_briefs,
  count(*) FILTER (WHERE rtrim(landing_path, '/') = '/seo/pris' AND received_offer) AS seo_price_briefs_with_offer
FROM briefs;
