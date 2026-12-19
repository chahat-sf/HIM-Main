-- Add THE MARQUEE (Rs 11,999, premium Korean velvet).
-- Sizes, colours, fit, shipping and category are copied from THE NOCTURNE.
-- Safe to run twice: nothing is inserted if the slug already exists.

SET @next_id = (SELECT COALESCE(MAX(id), 0) + 1 FROM products);
SET @exists = (SELECT COUNT(*) FROM products WHERE slug = 'the-marquee');

INSERT INTO products (
  id, slug, name, title, fabric, description, marketing_line,
  includes, category, image_url, images_json, price_cents,
  swatches_json, colors_json, sizes_json, size_fit, shipping,
  pdp_layout, is_active, sort_order
)
SELECT
  @next_id,
  'the-marquee',
  'THE MARQUEE',
  'The Marquee Black Velvet Jacket',
  'Premium Korean velvet',
  'A black velvet jacket with contrast ivory piping, wide lapels, flap pockets and a zip front.',
  'Made to be seen.',
  'Jacket',
  category,
  '/products/themarquee/signature.webp',
  CAST('["/products/themarquee/1.webp","/products/themarquee/2.webp","/products/themarquee/3.webp","/products/themarquee/4.webp","/products/themarquee/5.webp"]' AS JSON),
  1199900,
  swatches_json, colors_json, sizes_json, size_fit, shipping,
  pdp_layout, 1, 15
FROM products
WHERE name = 'THE NOCTURNE' AND @exists = 0
LIMIT 1;

SELECT id, slug, name, price_cents, image_url, is_active FROM products WHERE slug = 'the-marquee';
