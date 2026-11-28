-- Add optional image fields to navigation_items so each nav item can
-- carry a product image URL and a link target for the mega-menu image card.
ALTER TABLE navigation_items
  ADD COLUMN IF NOT EXISTS image_url  text,
  ADD COLUMN IF NOT EXISTS image_href text;
