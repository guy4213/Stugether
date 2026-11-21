-- =============================================================================
-- 20261116000001_remove_medicine_exposure_4.sql
-- Removes the stand-in course "להיות רופא-חשיפה למקצוע הרפואה 4" (copied from
-- Technion 02740235 by 20261010000004_external_degrees) from the medicine
-- departments of האוניברסיטה העברית and אוניברסיטת בן־גוריון.
--
-- Its "topics" are fragments of the course description split on commas
-- ("מעונות לנשים מוכות", "מכונים לילדים חריגים", ...), not course topics.
--
-- Deactivated, not deleted (as in 20261013000001_catalog_fixes): rooms.course_id
-- is ON DELETE RESTRICT, and enrollments and progress survive.
-- =============================================================================

UPDATE public.courses c
   SET is_active = false
  FROM public.departments d
  JOIN public.institutions i ON i.id = d.institution_id
 WHERE c.department_id = d.id
   AND c.code IS NULL
   AND c.name = 'להיות רופא-חשיפה למקצוע הרפואה 4'
   AND d.name = 'רפואה'
   AND i.name IN ('האוניברסיטה העברית', 'אוניברסיטת בן־גוריון');
