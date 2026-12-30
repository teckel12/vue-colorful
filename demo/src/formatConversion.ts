import { convertColor, formatColor, type ColorFormat, type ColorInput } from '../../src/color'

const round = (value: number, digits: number) => Number(value.toFixed(digits))

export function formatConversion(input: ColorInput, format: ColorFormat): string {
  if (format === 'hex' || format === 'p3') return formatColor(input, format)

  const color = format === 'rgb' ? convertColor(input, 'rgb')
    : format === 'hsl' ? convertColor(input, 'hsl')
      : format === 'hsv' ? convertColor(input, 'hsv')
        : format === 'oklch' ? convertColor(input, 'oklch')
          : convertColor(input, 'oklab')
  let channels: string
  let opacity: number
  switch (color.type) {
    case 'rgb':
      channels = [color.r, color.g, color.b].map(value => round(value, 0)).join(' ')
      opacity = color.a
      break
    case 'hsl':
      channels = `${round(color.h, 3)} ${round(color.s, 3)}% ${round(color.l, 3)}%`
      opacity = color.a
      break
    case 'hsv':
      channels = `${round(color.h, 3)} ${round(color.s, 3)}% ${round(color.v, 3)}%`
      opacity = color.a
      break
    case 'oklch':
      channels = `${round(color.l, 5)} ${round(color.c, 5)} ${round(color.h, 3)}`
      opacity = color.alpha
      break
    case 'oklab':
      channels = `${round(color.l, 5)} ${round(color.a, 5)} ${round(color.b, 5)}`
      opacity = color.alpha
      break
  }
  return `${format}(${channels}${opacity === 1 ? '' : ` / ${round(opacity, 3)}`})`
}
