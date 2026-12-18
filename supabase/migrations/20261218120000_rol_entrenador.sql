-- ═══════════════════════════════════════════════════════════════════════════════
-- 0006a · ROL ENTRENADOR.
-- Va solo en su archivo: un valor nuevo de un enum no se puede usar en la misma
-- transacción en que se crea, y la migración siguiente ya lo usa.
-- ═══════════════════════════════════════════════════════════════════════════════
alter type public.app_role add value if not exists 'trainer';
