// ** MUI Imports
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'

// ** Config
import themeConfig from 'src/configs/themeConfig'

/** The "DW" square. */
export const Monogram = ({ size = 28 }) => (
  <Box
    aria-hidden
    sx={{
      width: size,
      height: size,
      flexShrink: 0,
      display: 'grid',
      placeItems: 'center',
      borderRadius: '8px',
      border: theme => `1px solid ${theme.palette.divider}`,
      color: 'text.primary',
      fontSize: `${(size * 0.75) / 28}rem`,
      fontWeight: 600,
      letterSpacing: 0,
      backgroundColor: 'background.paper'
    }}
  >
    DW
  </Box>
)

/** "DW" monogram, then "Dec Walls" and a muted "Admin". `hideText` keeps only the monogram (collapsed menu). */
const BrandMark = ({ hideText = false }) => (
  <Box sx={{ display: 'flex', alignItems: 'center' }}>
    <Monogram />
    <Box
      sx={{
        ml: 2.5,
        gap: 1.5,
        display: 'flex',
        alignItems: 'baseline',
        whiteSpace: 'nowrap',
        opacity: hideText ? 0 : 1,
        transition: 'opacity .15s ease'
      }}
    >
      <Typography sx={{ fontSize: '1rem', lineHeight: '20px', fontWeight: 600, letterSpacing: 0, color: 'text.primary' }}>
        {themeConfig.templateName}
      </Typography>
      <Typography sx={{ fontSize: '0.75rem', lineHeight: '16px', color: 'text.disabled' }}>Admin</Typography>
    </Box>
  </Box>
)

export default BrandMark
