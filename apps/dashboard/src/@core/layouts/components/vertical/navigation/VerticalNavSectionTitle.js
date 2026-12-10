// ** MUI Imports
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'

// ** Custom Components Imports
import Translations from 'src/layouts/components/Translations'
import CanViewNavSectionTitle from 'src/layouts/components/acl/CanViewNavSectionTitle'

/**
 * A quiet sentence-case label over a group of menu rows. It sits closer to its own rows (4px) than to the
 * rows above (20px), and starts where the icons start (24px). Collapsed, it becomes a short hairline.
 */
const VerticalNavSectionTitle = ({ item, navHover, settings }) => {
  const collapsed = settings.navCollapsed && !navHover

  return (
    <CanViewNavSectionTitle navTitle={item}>
      <Box component='li' className='nav-section-title' sx={{ listStyle: 'none', mt: 5, mb: 1, px: 6 }}>
        {collapsed ? (
          <Box sx={{ mx: 'auto', width: 16, height: '1px', my: 2.5, backgroundColor: 'divider' }} />
        ) : (
          <Typography
            noWrap
            sx={{ display: 'block', fontSize: '0.75rem', lineHeight: '20px', letterSpacing: 0, color: 'text.disabled' }}
          >
            <Translations text={item.sectionTitle} />
          </Typography>
        )}
      </Box>
    </CanViewNavSectionTitle>
  )
}

export default VerticalNavSectionTitle
