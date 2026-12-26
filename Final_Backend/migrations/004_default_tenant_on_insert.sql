-- Migration 004: fill in tenant_id on INSERT
-- ============================================================================
-- Migration 002 makes tenant_id NOT NULL on every tenant-scoped table, but the
-- application's INSERT statements do not supply it, so creating a restaurant,
-- menu item, order, rider or review fails with a not-null violation (23502).
--
-- These triggers derive tenant_id when the caller leaves it out:
--   * child rows inherit the tenant of their restaurant / order
--   * restaurants use their manager's tenant
--   * anything else falls back to the default tenant created by migration 002
-- An explicitly supplied tenant_id is never changed.

CREATE OR REPLACE FUNCTION set_default_tenant_id()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.tenant_id IS NOT NULL THEN
        RETURN NEW;
    END IF;

    IF TG_TABLE_NAME = 'restaurants' THEN
        SELECT ut.tenant_id INTO NEW.tenant_id
        FROM UserTenants ut
        WHERE ut.user_id = NEW.manager_id AND ut.status = 'active'
        ORDER BY ut.joined_at DESC
        LIMIT 1;
    ELSIF TG_TABLE_NAME = 'orderitems' THEN
        SELECT o.tenant_id INTO NEW.tenant_id
        FROM Orders o WHERE o.order_id = NEW.order_id;
    ELSIF TG_TABLE_NAME IN ('branches', 'menuitems', 'orders', 'ratingsandreviews') THEN
        SELECT r.tenant_id INTO NEW.tenant_id
        FROM Restaurants r WHERE r.restaurant_id = NEW.restaurant_id;
    END IF;

    NEW.tenant_id := COALESCE(NEW.tenant_id, '00000000-0000-0000-0000-000000000001');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE
    t TEXT;
BEGIN
    FOREACH t IN ARRAY ARRAY['restaurants', 'branches', 'menuitems', 'orders',
                             'orderitems', 'riders', 'ratingsandreviews']
    LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS set_default_tenant_id ON %I', t);
        EXECUTE format('CREATE TRIGGER set_default_tenant_id BEFORE INSERT ON %I
                        FOR EACH ROW EXECUTE FUNCTION set_default_tenant_id()', t);
    END LOOP;
END
$$;
