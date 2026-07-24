-- ─────────────────────────────────────────────────────────────
--  OPTIONAL: database-level enforcement of "order PAID → table FREE".
--
--  The application already does this atomically inside OrdersService.pay()
--  (recommended, portable, testable). This trigger is a belt-and-suspenders
--  safety net for cases where the DB is written to outside the API.
--
--  Apply it AFTER `prisma migrate` with:
--    psql "$DATABASE_URL" -f prisma/triggers.sql
-- ─────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION release_table_on_paid()
RETURNS TRIGGER AS $$
BEGIN
  -- Only act when status transitions INTO 'PAID' (or 'CANCELLED').
  IF NEW.status IN ('PAID', 'CANCELLED')
     AND (OLD.status IS DISTINCT FROM NEW.status) THEN
    UPDATE tables
       SET status = 'FREE',
           current_order_id = NULL
     WHERE id = NEW.table_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_release_table_on_paid ON orders;

CREATE TRIGGER trg_release_table_on_paid
AFTER UPDATE OF status ON orders
FOR EACH ROW
EXECUTE FUNCTION release_table_on_paid();
