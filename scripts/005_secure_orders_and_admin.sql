-- Run after 001-004. Safe to run more than once.

-- 1. The old admin_users policy read admin_users from inside itself, which
--    PostgreSQL rejects as infinite recursion. Every query that touched an
--    admin policy failed, including customers reading their own orders.
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM public.admin_users WHERE id = auth.uid());
$$;

DROP POLICY IF EXISTS "Admins can view admin users" ON public.admin_users;
DROP POLICY IF EXISTS "Users can see their own admin row" ON public.admin_users;
CREATE POLICY "Users can see their own admin row" ON public.admin_users
  FOR SELECT USING (id = auth.uid());

DROP POLICY IF EXISTS "Admins can insert products" ON public.products;
CREATE POLICY "Admins can insert products" ON public.products
  FOR INSERT WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update products" ON public.products;
CREATE POLICY "Admins can update products" ON public.products
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete products" ON public.products;
CREATE POLICY "Admins can delete products" ON public.products
  FOR DELETE USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can view all orders" ON public.orders;
CREATE POLICY "Admins can view all orders" ON public.orders
  FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can update orders" ON public.orders;
CREATE POLICY "Admins can update orders" ON public.orders
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can view all order items" ON public.order_items;
CREATE POLICY "Admins can view all order items" ON public.order_items
  FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
CREATE POLICY "Admins can view all profiles" ON public.profiles
  FOR SELECT USING (public.is_admin());

-- 2. Customers could insert their own "completed" orders without paying.
--    Orders are now written only by the server, after Stripe confirms payment.
DROP POLICY IF EXISTS "Users can insert their own orders" ON public.orders;

-- 3. One order per Stripe checkout, so a reused link cannot create a second.
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS stripe_session_id TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_stripe_session_id
  ON public.orders(stripe_session_id);

-- 4. Deleting a product must not delete it from past orders.
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS product_name TEXT;
ALTER TABLE public.order_items DROP CONSTRAINT IF EXISTS order_items_product_id_fkey;
ALTER TABLE public.order_items ADD CONSTRAINT order_items_product_id_fkey
  FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE SET NULL;

-- 5. Lets the admin page show who placed each order.
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_user_id_profiles_fkey;
ALTER TABLE public.orders ADD CONSTRAINT orders_user_id_profiles_fkey
  FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

-- 6. NOT VALID: applies to new rows without failing on old ones.
ALTER TABLE public.cart_items DROP CONSTRAINT IF EXISTS cart_items_quantity_positive;
ALTER TABLE public.cart_items ADD CONSTRAINT cart_items_quantity_positive
  CHECK (quantity > 0) NOT VALID;

-- 7. Records a paid order, its items and the stock change together, or not at all.
CREATE OR REPLACE FUNCTION public.create_paid_order(
  p_user_id UUID,
  p_session_id TEXT,
  p_payment_intent_id TEXT,
  p_total_in_cents INTEGER,
  p_shipping_address JSONB,
  p_items JSONB
)
RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_order_id UUID;
BEGIN
  INSERT INTO public.orders (
    user_id, stripe_session_id, stripe_payment_intent_id,
    total_amount_in_cents, status, shipping_address
  )
  VALUES (
    p_user_id, p_session_id, p_payment_intent_id,
    p_total_in_cents, 'completed', p_shipping_address
  )
  ON CONFLICT (stripe_session_id) DO NOTHING
  RETURNING id INTO v_order_id;

  -- Already recorded (page refreshed, or opened twice): return that order.
  IF v_order_id IS NULL THEN
    SELECT id INTO v_order_id FROM public.orders
    WHERE stripe_session_id = p_session_id AND user_id = p_user_id;
    RETURN v_order_id;
  END IF;

  INSERT INTO public.order_items (order_id, product_id, product_name, quantity, price_in_cents)
  SELECT v_order_id, p.id, i.product_name, i.quantity, i.price_in_cents
  FROM jsonb_to_recordset(p_items)
    AS i(product_id UUID, product_name TEXT, quantity INTEGER, price_in_cents INTEGER)
  LEFT JOIN public.products p ON p.id = i.product_id;

  UPDATE public.products p
  SET stock_quantity = GREATEST(p.stock_quantity - i.quantity, 0)
  FROM jsonb_to_recordset(p_items) AS i(product_id UUID, quantity INTEGER)
  WHERE p.id = i.product_id;

  DELETE FROM public.cart_items WHERE user_id = p_user_id;

  RETURN v_order_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_paid_order(UUID, TEXT, TEXT, INTEGER, JSONB, JSONB)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_paid_order(UUID, TEXT, TEXT, INTEGER, JSONB, JSONB)
  TO service_role;
