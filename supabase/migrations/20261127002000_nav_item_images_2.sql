ALTER TABLE navigation_items
  ADD COLUMN IF NOT EXISTS image_url_2  text,
  ADD COLUMN IF NOT EXISTS image_href_2 text;
