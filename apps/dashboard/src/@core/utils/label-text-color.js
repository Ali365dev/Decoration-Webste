const toRgb = hex => {
  const full = hex.length === 4 ? hex.replace(/[^#]/g, '$&$&') : hex

  return [1, 3, 5].map(i => parseInt(full.slice(i, i + 2), 16))
}

const mix = (from, to, amount) => from.map((value, i) => Math.round(value + (to[i] - value) * amount))

const luminance = rgb => {
  const [r, g, b] = rgb.map(value => {
    const v = value / 255

    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })

  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

const contrast = (a, b) => (Math.max(luminance(a), luminance(b)) + 0.05) / (Math.min(luminance(a), luminance(b)) + 0.05)

/**
 * Text colour for a small label: the same hue as `name`, darkened (or lightened in dark mode) only as far
 * as it takes to read on its own 12% tint. Follows whichever main colour is picked in the settings panel.
 */
export const labelTextColor = (palette, name) => {
  const main = toRgb(palette[name].main)
  const tint = mix(toRgb(palette.background.paper), main, 0.12)
  const end = palette.mode === 'dark' ? [255, 255, 255] : [0, 0, 0]
  let text = main
  for (let amount = 0.05; contrast(text, tint) < 5 && amount <= 1; amount += 0.05) text = mix(main, end, amount)

  return `rgb(${text.join(', ')})`
}
