// JS copy of packages/domain/src/catalog/product-types.ts for the dashboard, which cannot import the
// TypeScript package. tests/unit/dashboard-product-mapping.test.ts fails if the two drift apart.

export const PRODUCT_TYPES = {
  "bedding": {
    "key": "bedding",
    "label": "Bedding & linen",
    "defaultOptionLabel": "Size",
    "addonGroups": [],
    "specs": [
      {
        "key": "fabric",
        "label": "Fabric",
        "hint": "For example 100% cotton sateen"
      },
      {
        "key": "threadCount",
        "label": "Thread count / GSM",
        "hint": "For example 300 TC"
      },
      {
        "key": "pieceSizes",
        "label": "Size per piece",
        "hint": "For example Sheet 90 × 100 in, pillow cover 20 × 30 in"
      },
      {
        "key": "includes",
        "label": "Includes",
        "hint": "For example 1 bed sheet, 2 pillow covers"
      },
      {
        "key": "care",
        "label": "Care",
        "hint": "For example Machine wash cold"
      }
    ]
  },
  "wall_art": {
    "key": "wall_art",
    "label": "Wall art",
    "defaultOptionLabel": "Size",
    "addonGroups": [
      "Frame"
    ],
    "specs": [
      {
        "key": "material",
        "label": "Material",
        "hint": "For example Canvas, acrylic, MDF"
      },
      {
        "key": "finish",
        "label": "Print / finish",
        "hint": "For example Matte giclée print"
      },
      {
        "key": "thickness",
        "label": "Thickness",
        "hint": "For example 1.5 in stretcher bar"
      },
      {
        "key": "orientation",
        "label": "Orientation",
        "hint": "Portrait, landscape or square"
      },
      {
        "key": "hanging",
        "label": "Hanging",
        "hint": "For example Hook fitted on the back"
      },
      {
        "key": "readyToHang",
        "label": "Ready to hang",
        "hint": "Yes or no"
      }
    ]
  },
  "wall_clock": {
    "key": "wall_clock",
    "label": "Wall clock",
    "defaultOptionLabel": "Size",
    "addonGroups": [],
    "specs": [
      {
        "key": "material",
        "label": "Material",
        "hint": "For example Acrylic and MDF"
      },
      {
        "key": "diameter",
        "label": "Diameter",
        "hint": "For example 24 in"
      },
      {
        "key": "movement",
        "label": "Movement",
        "hint": "For example Silent sweep"
      },
      {
        "key": "battery",
        "label": "Battery",
        "hint": "For example 1 × AA, not included"
      },
      {
        "key": "hanging",
        "label": "Hanging"
      }
    ]
  },
  "mirror": {
    "key": "mirror",
    "label": "Mirror",
    "defaultOptionLabel": "Size",
    "addonGroups": [],
    "specs": [
      {
        "key": "frameMaterial",
        "label": "Frame material"
      },
      {
        "key": "glass",
        "label": "Glass",
        "hint": "For example 4 mm silver mirror"
      },
      {
        "key": "dimensions",
        "label": "Dimensions",
        "hint": "For example 24 × 36 in"
      },
      {
        "key": "hanging",
        "label": "Hanging"
      }
    ]
  },
  "furniture": {
    "key": "furniture",
    "label": "Furniture",
    "defaultOptionLabel": "Size",
    "addonGroups": [],
    "specs": [
      {
        "key": "material",
        "label": "Material"
      },
      {
        "key": "finish",
        "label": "Finish"
      },
      {
        "key": "dimensions",
        "label": "Dimensions (W × D × H)",
        "hint": "For example 48 × 14 × 30 in"
      },
      {
        "key": "assembly",
        "label": "Assembly",
        "hint": "For example Comes assembled"
      },
      {
        "key": "weightCapacity",
        "label": "Weight capacity"
      }
    ]
  },
  "lighting": {
    "key": "lighting",
    "label": "Lighting",
    "defaultOptionLabel": "Size",
    "addonGroups": [],
    "specs": [
      {
        "key": "material",
        "label": "Material"
      },
      {
        "key": "bulb",
        "label": "Bulb / LED",
        "hint": "For example Warm white LED, included"
      },
      {
        "key": "power",
        "label": "Power",
        "hint": "For example USB or 220 V plug"
      },
      {
        "key": "dimensions",
        "label": "Dimensions",
        "hint": "For example 24 × 36 in"
      },
      {
        "key": "cordLength",
        "label": "Cord length"
      }
    ]
  },
  "decor": {
    "key": "decor",
    "label": "Décor & gifts",
    "defaultOptionLabel": "Size",
    "addonGroups": [],
    "specs": [
      {
        "key": "material",
        "label": "Material"
      },
      {
        "key": "dimensions",
        "label": "Dimensions",
        "hint": "For example 24 × 36 in"
      },
      {
        "key": "includes",
        "label": "Includes"
      },
      {
        "key": "care",
        "label": "Care"
      }
    ]
  }
}

export const PRODUCT_TYPE_OPTIONS = Object.values(PRODUCT_TYPES).map(t => ({ value: t.key, label: t.label }))

export const getProductType = key => PRODUCT_TYPES[key] ?? PRODUCT_TYPES.decor

const CATEGORY_RULES = [
  [/clock/, 'wall_clock'],
  [/mirror/, 'mirror'],
  [/bed|sheet|duvet|quilt|comforter|towel|cushion|pillow|linen|curtain|blind|throw|blanket|mattress|cover|runner|napkin|apron|robe|mat(s)?(-|$)|coaster/, 'bedding'],
  [/wall-art|canvas|calligraphy|frame|acrylic|quote|landscape|couple|name-plate|sign/, 'wall_art'],
  [/decor|showpiece|planter|basket/, 'decor'],
  [/table|console|trolley|shel|ottoman|stool|furniture/, 'furniture'],
  [/lamp|(^|-)led(-|$)|light/, 'lighting']
]

export function defaultTypeForCategory(slug) {
  const s = (slug ?? '').toLowerCase()
  if (!s) return 'decor'
  for (const [pattern, key] of CATEGORY_RULES) if (pattern.test(s)) return key

  return 'decor'
}
