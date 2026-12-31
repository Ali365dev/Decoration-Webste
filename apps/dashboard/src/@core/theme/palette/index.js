// Light mode: each `main` reads at 4.5:1 or better on white, on the page grey and on its own 12% tint
// (the status labels), and white text reads on it.
const lightModeColors = {
  primary: { light: '#666CFF', main: '#474CC4', dark: '#3A3FA6', contrastText: '#FFF' },
  secondary: { light: '#6D788D', main: '#5A6477', dark: '#485061', contrastText: '#FFF' },
  error: { light: '#D9423E', main: '#BF2622', dark: '#9C1F1B', contrastText: '#FFF' },
  warning: { light: '#B26B00', main: '#8F5400', dark: '#734300', contrastText: '#FFF' },
  info: { light: '#1187AA', main: '#086A89', dark: '#06546D', contrastText: '#FFF' },
  success: { light: '#478F1C', main: '#35730E', dark: '#2A5B0B', contrastText: '#FFF' }
}

// Dark mode: lighter mains so links and labels read on dark cards, with dark text on filled buttons.
const darkModeColors = {
  primary: { light: '#ABAFFF', main: '#9A9EFF', dark: '#8287F5', contrastText: '#1F2030' },
  secondary: { light: '#B4BBCA', main: '#A3ABBD', dark: '#8D96AA', contrastText: '#1F2030' },
  error: { light: '#FF9895', main: '#FF8582', dark: '#F06C68', contrastText: '#1F2030' },
  warning: { light: '#FDBE42', main: '#FDB528', dark: '#DF9F23', contrastText: '#1F2030' },
  info: { light: '#40CDFA', main: '#26C6F9', dark: '#21AEDB', contrastText: '#1F2030' },
  success: { light: '#83E542', main: '#72E128', dark: '#64C623', contrastText: '#1F2030' }
}

const DefaultPalette = (mode, skin) => {
  // ** Vars
  const whiteColor = '#FFF'
  const lightColor = '76, 78, 100'
  const darkColor = '234, 234, 255'
  const mainColor = mode === 'light' ? lightColor : darkColor

  const defaultBgColor = () => {
    if (skin === 'bordered' && mode === 'light') {
      return whiteColor
    } else if (skin === 'bordered' && mode === 'dark') {
      return '#30334E'
    } else if (mode === 'light') {
      return '#F7F7F9'
    } else return '#282A42'
  }

  return {
    customColors: {
      dark: darkColor,
      main: mainColor,
      light: lightColor,
      darkBg: '#282A42',
      lightBg: '#F7F7F9',
      bodyBg: mode === 'light' ? '#F7F7F9' : '#282A42',
      trackBg: mode === 'light' ? '#F2F2F4' : '#41435C',
      avatarBg: mode === 'light' ? '#F1F1F3' : '#3F425C',
      tooltipBg: mode === 'light' ? '#262732' : '#464A65',
      tableHeaderBg: mode === 'light' ? '#F5F5F7' : '#3A3E5B'
    },
    mode: mode,
    common: {
      black: '#000',
      white: whiteColor
    },
    ...(mode === 'light' ? lightModeColors : darkModeColors),
    grey: {
      50: '#FAFAFA',
      100: '#F5F5F5',
      200: '#EEEEEE',
      300: '#E0E0E0',
      400: '#BDBDBD',
      500: '#9E9E9E',
      600: '#757575',
      700: '#616161',
      800: '#424242',
      900: '#212121',
      A100: '#F5F5F5',
      A200: '#EEEEEE',
      A400: '#BDBDBD',
      A700: '#616161'
    },
    text: {
      primary: mode === 'light' ? `rgb(${mainColor})` : `rgba(${mainColor}, 0.87)`,
      secondary: `rgba(${mainColor}, ${mode === 'light' ? 0.87 : 0.7})`,

      // Small notes, dates and section labels use this one, so it has to stay readable too.
      disabled: `rgba(${mainColor}, ${mode === 'light' ? 0.82 : 0.65})`
    },
    divider: `rgba(${mainColor}, 0.12)`,
    background: {
      paper: mode === 'light' ? whiteColor : '#30334E',
      default: defaultBgColor()
    },
    action: {
      active: `rgba(${mainColor}, 0.54)`,
      hover: `rgba(${mainColor}, 0.05)`,
      hoverOpacity: 0.05,
      selected: `rgba(${mainColor}, 0.08)`,
      disabled: `rgba(${mainColor}, 0.26)`,
      disabledBackground: `rgba(${mainColor}, 0.12)`,
      focus: `rgba(${mainColor}, 0.12)`
    }
  }
}

export default DefaultPalette
