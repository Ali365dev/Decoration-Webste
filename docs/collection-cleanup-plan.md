# Collections and categories cleanup

Done on 17 December 2026. No product was deleted. The 50 categories were then grouped as subcategories under 8 main categories (`scripts/catalog-subcategories.mjs`).

Backup: `backups/catalog-2026-12-17T06-12-34-992Z.json`

## Collections to keep (10 of 152)

| Collection | Products after | Products moved in from |
|---|---|---|
| New In | fills itself | – |
| Sale | fills itself | – |
| Wall Art | 76 | WOODEN WALL ART, ACRYLIC WALL ART, CANVAS WALL ART, Acrylic Wall Art Decor, Couple Wall Art, Quotes Wall Art, Kids Canvas Art, Laser Cutwork Frame, Nature & Landscape Art, Modern House Name Plates |
| Islamic Wall Art | 36 | Premium Islamic Decor, Islamic Canvas Art |
| Wall Clocks | 18 | Acrylic Wall Clocks |
| Mirrors | 11 | – |
| Home Decor | 22 | LUXURY HOME DECOR, LED Lamps, Decorative Showpieces |
| Furniture | 15 | Tables & Consoles, Serving Trolleys, Ottoman Stools |
| Bedding & Linen | 9 | Bath, Dining, Living |
| Baby & Nursery | 3 | NURSERY ESSENTIALS, Kids Learning Tools, Nursery Bedding |

## Categories to keep (50 of 156)

| Category | Products after | Products moved in from |
|---|---|---|
| Islamic Wall Art | 31 | Premium Islamic Decor |
| Islamic Canvas Art | 5 | – |
| Acrylic Wall Art | 5 | – |
| Modern Wall Art | 0 | – |
| Abstract Canvas Art | 0 | – |
| Floral Canvas Art | 0 | – |
| Nature & Landscape Art | 1 | – |
| Kids Canvas Art | 1 | – |
| Quotes Wall Art | 1 | – |
| Couple Wall Art | 1 | – |
| Custom Wall Art | 0 | – |
| Laser Cutwork Frames | 2 | Laser Cutwork |
| Decorative Frames | 0 | – |
| House Name Plates | 1 | – |
| Wall Clocks | 18 | Acrylic Wall Clocks |
| Mirrors | 11 | – |
| Lamps | 5 | – |
| Decorative Showpieces | 3 | – |
| Planters | 0 | – |
| Shelves & Storage | 0 | – |
| Storage Baskets | 0 | – |
| Tables & Consoles | 13 | – |
| Serving Trolleys | 1 | – |
| Ottoman Stools | 0 | – |
| Bedsheets | 2 | – |
| Bedspreads | 2 | – |
| Comforter Sets | 1 | – |
| Duvet Sets | 0 | – |
| Quilts | 0 | – |
| Blankets & Throws | 0 | – |
| Pillow Covers | 0 | – |
| Cushion Covers | 1 | – |
| Bath Towels | 2 | Bath Mats |
| Bathrobes | 0 | – |
| Table Covers | 1 | – |
| Table Runners | 0 | – |
| Table Mats | 0 | – |
| Prayer Mats | 0 | – |
| Quran Covers | 1 | – |
| Islamic Gift Sets | 0 | – |
| Velvet Curtains | 0 | – |
| Jacquard Curtains | 0 | – |
| Sheer & Net Curtains | 0 | – |
| Curtain Rods & Pipes | 0 | – |
| Roller Blinds | 0 | – |
| Roman Blinds | 0 | – |
| Zebra Blinds | 0 | – |
| Baby Cot Sets | 0 | – |
| Nursery Bedding | 0 | – |
| Kids Learning Tools | 2 | – |

## Other changes that go with it

- **Menu:** Home, New In, Wall Art (Islamic Wall Art, Wall Clocks, Mirrors), Home Decor (Furniture), Bedding & Linen, Baby & Nursery, Sale. The two photos in the New In dropdown go with the dropdown.
- **Home page:** the Curtains & Blinds section, the "sas" test section, the Curtains tile and the empty Best Seller and Top Rated tabs go. The "Candle For" tile opens Home Decor.
- **Old links:** removed collection addresses forward to the closest kept one.
- **Backup:** saved to the `backups` folder first, and `node scripts/catalog-cleanup.mjs --restore <file>` puts it back.

## Collections to delete (142)

- Abstract Canvas Art (`abstract-canvas-art`)
- Accessories (`accessories`)
- ACRYLIC WALL ART (`acrylic-wall-art`)
- Acrylic Wall Art Decor (`acrylic-wall-art-decor`)
- Acrylic Wall Clocks (`acrylic-wall-clocks`)
- Baby Bassinets (`baby-bassinets`)
- Baby Comforter Sets (`baby-comforter-sets`)
- Baby Cot Sets (`baby-cot-sets`)
- NURSERY ESSENTIALS (`baby-nursery-essentials`)
- SHOP & SERVICES (`baby-shop-services`)
- SLEEP & COMFORT (`baby-sleep-comfort`)
- Baby Support Seats (`baby-support-seats`)
- Bath (`bath`)
- Bath Mats (`bath-mats`)
- Bath Towels (`bath-towels`)
- Bathrobes (`bathrobes`)
- Bed Runners (`bed-runners`)
- BATH LINEN (`bedding-bath-linen`)
- BED LINEN (`bedding-bed-linen`)
- COMFORT & LUXURY (`bedding-comfort-luxury`)
- Bedding & Cushion Fillings (`bedding-cushion-fillings`)
- BEDDING ESSENTIALS (`bedding-essentials`)
- ISLAMIC ESSENTIALS (`bedding-islamic-essentials`)
- KITCHEN LINEN (`bedding-kitchen-linen`)
- Bedsheets (`bedsheets`)
- Bedspreads (`bedspreads`)
- Best Sellers (`best-sellers`)
- Blankets & Throws (`blankets-throws`)
- BLINDS & TRACK SYSTEMS (`blinds-track-systems`)
- Bridal Islamic Gift Sets (`bridal-islamic-gift-sets`)
- Business Signs & Logos (`business-signs-logos`)
- CUSTOM & PERSONALIZED (`canvas-custom`)
- CANVAS WALL ART (`canvas-wall-art`)
- Carry Nests (`carry-nests`)
- Ceiling Tracks & Railings (`ceiling-tracks-railing`)
- Cloth Napkins (`cloth-napkins`)
- Comforter Sets (`comforter-sets`)
- Cot Accessories (`cot-accessories`)
- Couple Prayer Mat Sets (`couple-prayer-mat-sets`)
- Couple Wall Art (`couple-wall-art`)
- Coverlets (`coverlets`)
- Accessories & Railings (`curtain-accessories`)
- Best Sellers (`curtain-best-sellers`)
- Curtain Installation Service (`curtain-installation-service`)
- New Arrivals (`curtain-new-arrivals`)
- Curtain Rods & Pipes (`curtain-rods-pipes`)
- CURTAINS & BLINDS (`curtains-and-blinds`)
- CURTAINS BY DESIGN (`curtains-by-design`)
- CURTAINS BY FABRIC (`curtains-by-fabric`)
- SHOP & SERVICES (`curtains-shop-services`)
- SPECIAL COLLECTIONS (`curtains-special-collections`)
- Cushion Covers (`cushion-covers`)
- Business Signs & Logos (`custom-business-signs`)
- Custom Curtain Orders (`custom-curtain-orders`)
- Custom Design Orders (`custom-design-orders`)
- Custom-Made Bedding (`custom-made-bedding`)
- Custom-Made Curtains (`custom-made-curtains`)
- Custom-Made Sets (`custom-made-sets`)
- Custom Photo Canvas (`custom-photo-canvas`)
- Custom Wall Art (`custom-wall-art`)
- Decorative Frames (`decorative-frames`)
- Decorative Showpieces (`decorative-showpieces`)
- Designer Bedsheets (`designer-bedsheets`)
- Digitally Printed Curtains (`digitally-printed-curtains`)
- Dining (`dining`)
- Duvet Sets (`duvet-sets`)
- End Caps & Finials (`end-caps-finials`)
- Floral Canvas Art (`floral-canvas-art`)
- Gradient & Double-Shade Curtains (`gradient-double-shade-curtains`)
- Gradient Double Shaded (`gradient-double-shaded-curtains`)
- Hand-Painted Canvas Art (`hand-painted-canvas-art`)
- PREMIUM BLINDS (`home-decor-blinds`)
- CURTAINS AND BLINDS (`home-decor-curtains`)
- LUXURY HOME DECOR (`home-decor-luxury`)
- Islamic Canvas Art (`islamic-canvas-art`)
- Islamic Gift Sets (`islamic-gift-sets`)
- Jacquard Curtains (`jacquard-curtains`)
- Jute Curtains (`jute-curtains`)
- Kids Canvas Art (`kids-canvas-art`)
- Kids’ Curtains (`kids-curtains`)
- Kids & Decorative Wall Art (`kids-decorative-wall-art`)
- Kids Learning Tools (`kids-learning-tools`)
- Kids Name Signs (`kids-name-signs`)
- Kids Nursery Sets (`kids-nursery-sets`)
- Kids Prayer Mats (`kids-prayer-mats`)
- Kids Printed Curtains (`kids-printed-curtains`)
- Kitchen Aprons (`kitchen-aprons`)
- Laser-Cut Velvet Curtains (`laser-cut-velvet-curtains`)
- Laser Cutwork (`laser-cutwork-curtains`)
- Laser Cutwork Frame (`laser-cutwork-frame`)
- Laundry Bags (`laundry-bags`)
- LED Lamps (`led-lamps`)
- Legends & Personalities Art (`legends-personalities-art`)
- Living (`living`)
- Luxury Bridal Bedding (`luxury-bridal-bedding`)
- Luxury Curtain Collection (`luxury-curtain-collection`)
- Luxury Velvet Curtains (`luxury-velvet-curtains`)
- Mattress Protectors (`mattress-protectors`)
- Mattress Toppers (`mattress-toppers`)
- Modern Canvas Art (`modern-canvas-art`)
- Modern House Name Plates (`modern-house-name-plates`)
- Modern Wall Art (`modern-wall-art`)
- Motivational Quote Art (`motivational-quote-art`)
- Nature & Landscape Art (`nature-landscape-art`)
- New Arrivals (`new-arrivals`)
- Nursery Bedding (`nursery-bedding`)
- Ottoman Stools (`ottoman-stools`)
- Personalized Name Plates (`personalized-name-plates`)
- Personalized Prayer Mats (`personalized-prayer-mats`)
- Personalized Quran Covers (`personalized-quran-covers`)
- Pillow Covers (`pillow-covers`)
- Planters (`planters`)
- Prayer Mats (`prayer-mats`)
- Premium Blinds (`premium-blinds`)
- Premium Curtains (`premium-curtains`)
- Premium Islamic Decor (`premium-islamic-decor`)
- Quilts (`quilts`)
- Quotes Wall Art (`quotes-wall-art`)
- Quran Covers (`quran-covers`)
- Roller Blinds (`roller-blinds`)
- Roman Blinds (`roman-blinds`)
- Serving Trolleys (`serving-trolleys`)
- Sheer / Net Curtains (`sheer-net-curtains`)
- Shelves & Storage (`shelves`)
- Signature Canvas Art (`signature-canvas-art`)
- Silk Curtains (`silk-curtains`)
- Snuggle Beds (`snuggle-beds`)
- Storage Baskets (`storage-baskets`)
- Table Covers (`table-covers`)
- Table Decor (`table-decor`)
- Table Mats (`table-mats`)
- Table Runners (`table-runners`)
- Tables & Consoles (`tables-consoles`)
- Tassels & Trimmings (`tassels-trimmings`)
- Tea Coaster (`tea-coaster`)
- Tie Belts & Holdbacks (`tie-belts-holdbacks`)
- Velvet Bedsheets (`velvet-bedsheets`)
- Velvet Curtains (`velvet-curtains`)
- CUSTOM & PERSONALIZED (`wall-art-custom`)
- Wholesale Enquiries (`wholesale-enquiries`)
- WOODEN WALL ART (`wooden-wall-art`)
- Zebra Blinds (`zebra-blinds`)

## Categories to delete (106)

- Accessories (`accessories`)
- ACRYLIC WALL ART (`acrylic-wall-art`)
- Acrylic Wall Clocks (`acrylic-wall-clocks`)
- BABY & NURSERY (`baby-and-nursery`)
- Baby Bassinets (`baby-bassinets`)
- Baby Comforter Sets (`baby-comforter-sets`)
- NURSERY ESSENTIALS (`baby-nursery-essentials`)
- SHOP & SERVICES (`baby-shop-services`)
- SLEEP & COMFORT (`baby-sleep-comfort`)
- Baby Support Seats (`baby-support-seats`)
- Bath Mats (`bath-mats`)
- Bed Runners (`bed-runners`)
- BEDDING (`bedding`)
- BATH LINEN (`bedding-bath-linen`)
- BED LINEN (`bedding-bed-linen`)
- COMFORT & LUXURY (`bedding-comfort-luxury`)
- Bedding & Cushion Fillings (`bedding-cushion-fillings`)
- BEDDING ESSENTIALS (`bedding-essentials`)
- ISLAMIC ESSENTIALS (`bedding-islamic-essentials`)
- KITCHEN LINEN (`bedding-kitchen-linen`)
- Best Sellers (`best-sellers`)
- BLINDS & TRACK SYSTEMS (`blinds-track-systems`)
- Bridal Islamic Gift Sets (`bridal-islamic-gift-sets`)
- Business Signs & Logos (`business-signs-logos`)
- CANVAS & WALL ART (`canvas-and-wall-art`)
- CUSTOM & PERSONALIZED (`canvas-custom`)
- CANVAS WALL ART (`canvas-wall-art`)
- Carry Nests (`carry-nests`)
- Ceiling Tracks & Railings (`ceiling-tracks-railing`)
- Cloth Napkins (`cloth-napkins`)
- Cot Accessories (`cot-accessories`)
- Couple Prayer Mat Sets (`couple-prayer-mat-sets`)
- Accessories & Railings (`curtain-accessories`)
- Best Sellers (`curtain-best-sellers`)
- Curtain Installation Service (`curtain-installation-service`)
- New Arrivals (`curtain-new-arrivals`)
- CURTAINS & BLINDS (`curtains-and-blinds`)
- CURTAINS BY DESIGN (`curtains-by-design`)
- CURTAINS BY FABRIC (`curtains-by-fabric`)
- SHOP & SERVICES (`curtains-shop-services`)
- SPECIAL COLLECTIONS (`curtains-special-collections`)
- Business Signs & Logos (`custom-business-signs`)
- Custom Curtain Orders (`custom-curtain-orders`)
- Custom Design Orders (`custom-design-orders`)
- Custom-Made Bedding (`custom-made-bedding`)
- Custom-Made Curtains (`custom-made-curtains`)
- Custom-Made Sets (`custom-made-sets`)
- Custom Photo Canvas (`custom-photo-canvas`)
- Designer Bedsheets (`designer-bedsheets`)
- Digitally Printed Curtains (`digitally-printed-curtains`)
- End Caps & Finials (`end-caps-finials`)
- Gradient & Double-Shade Curtains (`gradient-double-shade-curtains`)
- Gradient Double Shaded (`gradient-double-shaded-curtains`)
- Hand-Painted Canvas Art (`hand-painted-canvas-art`)
- HOME DECOR (`home-decor`)
- PREMIUM BLINDS (`home-decor-blinds`)
- CURTAINS AND BLINDS (`home-decor-curtains`)
- FURNITURE (`home-decor-furniture`)
- LUXURY HOME DECOR (`home-decor-luxury`)
- Jute Curtains (`jute-curtains`)
- Kids’ Curtains (`kids-curtains`)
- Kids & Decorative Wall Art (`kids-decorative-wall-art`)
- Kids Name Signs (`kids-name-signs`)
- Kids Nursery Sets (`kids-nursery-sets`)
- Kids Prayer Mats (`kids-prayer-mats`)
- Kids Printed Curtains (`kids-printed-curtains`)
- Kitchen Aprons (`kitchen-aprons`)
- Laser-Cut Velvet Curtains (`laser-cut-velvet-curtains`)
- Laser Cutwork (`laser-cutwork-curtains`)
- Laundry Bags (`laundry-bags`)
- Legends & Personalities Art (`legends-personalities-art`)
- Luxury Bridal Bedding (`luxury-bridal-bedding`)
- Luxury Curtain Collection (`luxury-curtain-collection`)
- Luxury Velvet Curtains (`luxury-velvet-curtains`)
- Mattress Protectors (`mattress-protectors`)
- Mattress Toppers (`mattress-toppers`)
- Modern Canvas Art (`modern-canvas-art`)
- Motivational Quote Art (`motivational-quote-art`)
- New Arrivals (`new-arrivals`)
- NEW IN (`new-in`)
- BABY & NURSERY (`new-in-baby`)
- BEDDING (`new-in-bedding`)
- CURTAINS & BLINDS (`new-in-curtains`)
- HOME DECOR (`new-in-home-decor`)
- SHOP NEW IN (`new-in-shop`)
- CANVAS & WALL ART (`new-in-wall-art`)
- Personalized Name Plates (`personalized-name-plates`)
- Personalized Prayer Mats (`personalized-prayer-mats`)
- Personalized Quran Covers (`personalized-quran-covers`)
- Premium Blinds (`premium-blinds`)
- Premium Curtains (`premium-curtains`)
- Premium Islamic Decor (`premium-islamic-decor`)
- SALE (`sale`)
- Signature Canvas Art (`signature-canvas-art`)
- Silk Curtains (`silk-curtains`)
- Snuggle Beds (`snuggle-beds`)
- Table Decor (`table-decor`)
- Tassels & Trimmings (`tassels-trimmings`)
- Tea Coaster (`tea-coaster`)
- Tie Belts & Holdbacks (`tie-belts-holdbacks`)
- Velvet Bedsheets (`velvet-bedsheets`)
- CUSTOM & PERSONALIZED (`wall-art-custom`)
- Wholesale Enquiries (`wholesale-enquiries`)
- WOODEN WALL ART (`wooden-wall-art`)
- ZZ Test Child (`zz-test-child`)
- ZZ Test Parent (`zz-test-parent`)
