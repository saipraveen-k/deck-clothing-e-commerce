-- Insert categories
INSERT INTO public.categories (name, slug, description) VALUES
  ('T-Shirts', 't-shirts', 'Premium streetwear t-shirts'),
  ('Hoodies', 'hoodies', 'Comfortable and stylish hoodies'),
  ('Accessories', 'accessories', 'Complete your look with our accessories'),
  ('Bottoms', 'bottoms', 'Pants, shorts, and more')
ON CONFLICT (slug) DO NOTHING;

-- Insert products
INSERT INTO public.products (name, slug, description, price_in_cents, category_id, image_url, stock_quantity, is_featured) VALUES
  (
    'Classic Deck Tee',
    'classic-deck-tee',
    'Our signature tee featuring the iconic Deck logo. Made from 100% organic cotton for ultimate comfort and durability.',
    2999,
    (SELECT id FROM public.categories WHERE slug = 't-shirts'),
    '/placeholder.svg?height=600&width=600',
    50,
    true
  ),
  (
    'Oversized Deck Tee',
    'oversized-deck-tee',
    'Relaxed fit oversized tee with bold Deck branding. Perfect for a laid-back streetwear look.',
    3499,
    (SELECT id FROM public.categories WHERE slug = 't-shirts'),
    '/placeholder.svg?height=600&width=600',
    45,
    true
  ),
  (
    'Deck Graphic Tee - Waves',
    'deck-graphic-tee-waves',
    'Limited edition graphic tee featuring unique wave artwork. Express yourself with this statement piece.',
    3299,
    (SELECT id FROM public.categories WHERE slug = 't-shirts'),
    '/placeholder.svg?height=600&width=600',
    30,
    false
  ),
  (
    'Essential Deck Hoodie',
    'essential-deck-hoodie',
    'Premium heavyweight hoodie with embroidered logo. Your new go-to for everyday comfort.',
    6999,
    (SELECT id FROM public.categories WHERE slug = 'hoodies'),
    '/placeholder.svg?height=600&width=600',
    35,
    true
  ),
  (
    'Deck Zip-Up Hoodie',
    'deck-zip-up-hoodie',
    'Versatile zip-up hoodie featuring side pockets and adjustable hood. Style meets functionality.',
    7999,
    (SELECT id FROM public.categories WHERE slug = 'hoodies'),
    '/placeholder.svg?height=600&width=600',
    28,
    false
  ),
  (
    'Deck Cargo Pants',
    'deck-cargo-pants',
    'Utility-inspired cargo pants with multiple pockets. Crafted for both style and practicality.',
    8999,
    (SELECT id FROM public.categories WHERE slug = 'bottoms'),
    '/placeholder.svg?height=600&width=600',
    40,
    false
  ),
  (
    'Deck Beanie',
    'deck-beanie',
    'Soft knit beanie with woven Deck label. Essential cold weather accessory.',
    1999,
    (SELECT id FROM public.categories WHERE slug = 'accessories'),
    '/placeholder.svg?height=600&width=600',
    60,
    false
  ),
  (
    'Deck Cap',
    'deck-cap',
    'Classic 6-panel cap with embroidered logo. Adjustable strap for the perfect fit.',
    2499,
    (SELECT id FROM public.categories WHERE slug = 'accessories'),
    '/placeholder.svg?height=600&width=600',
    55,
    false
  )
ON CONFLICT (slug) DO NOTHING;
