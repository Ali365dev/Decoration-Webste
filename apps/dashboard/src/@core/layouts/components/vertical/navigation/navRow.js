// Shared metrics for sidebar rows, so links, groups and section labels line up on one grid.
// Row 36px, 2px apart; 18px icons in one column; labels start at 40px; nested labels align with them.

// ** MUI Imports
import Box from '@mui/material/Box'

// ** Util Import
import { hexToRGBA } from 'src/@core/utils/hex-to-rgba'

export const ROW_HEIGHT = 36

export const ICON_SIZE = 18

/** Horizontal padding (MUI spacing units) that centres the 18px icon when the menu is collapsed. */
export const collapsedPad = (collapsedNavWidth, navigationBorderWidth) =>
  (collapsedNavWidth - navigationBorderWidth - ICON_SIZE - 16) / 8

export const rowButtonSx = {
  minHeight: ROW_HEIGHT,
  py: 0,
  borderRadius: '8px',
  transition: 'background-color .15s ease, color .15s ease',
  '&:hover': { backgroundColor: 'action.hover' },
  '&.Mui-focusVisible': {
    outline: theme => `2px solid ${theme.palette.primary.main}`,
    outlineOffset: -2,
    backgroundColor: 'action.hover'
  },
  '&.active, &.active:hover': { backgroundColor: 'action.selected' }
}

export const rowLabelSx = {
  fontSize: '0.875rem',
  lineHeight: '20px',
  letterSpacing: 0
}

/** The sidebar's one signature detail: a quiet count of work waiting, in the theme's primary colour. */
export const CountTag = ({ value }) =>
  value ? (
    <Box
      component='span'
      aria-label={`${value} waiting`}
      sx={{
        minWidth: 20,
        height: 20,
        px: 1.5,
        flexShrink: 0,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: '6px',
        fontSize: '0.75rem',
        fontWeight: 500,
        lineHeight: 1,
        fontVariantNumeric: 'tabular-nums',
        color: 'primary.main',
        backgroundColor: theme => hexToRGBA(theme.palette.primary.main, 0.12)
      }}
    >
      {value}
    </Box>
  ) : null
