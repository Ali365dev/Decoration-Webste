// ** MUI Imports
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import ButtonBase from '@mui/material/ButtonBase'

// ** Icon Imports
import Icon from 'src/@core/components/icon'

const STORE_URL = process.env.NEXT_PUBLIC_STOREFRONT_URL || ''

/** Sits under the menu: opens the live shop in a new tab, so staff can check what customers see. */
const ViewStoreLink = ({ settings, navHover }) => {
  if (!STORE_URL) return null
  const collapsed = settings?.navCollapsed && !navHover
  const host = STORE_URL.replace(/^https?:\/\//, '').replace(/\/$/, '')

  return (
    <Box sx={{ px: 3, py: 3, borderTop: theme => `1px solid ${theme.palette.divider}` }}>
      <ButtonBase
        component='a'
        href={STORE_URL}
        target='_blank'
        rel='noopener noreferrer'
        aria-label='View store in a new tab'
        sx={{
          width: '100%',
          minHeight: 36,
          px: 3,
          gap: 2.5,
          borderRadius: '8px',
          justifyContent: collapsed ? 'center' : 'flex-start',
          color: 'text.secondary',
          transition: 'background-color .15s ease, color .15s ease',
          '&:hover': { backgroundColor: 'action.hover', color: 'text.primary' },
          '&.Mui-focusVisible': { outline: theme => `2px solid ${theme.palette.primary.main}`, outlineOffset: 2 }
        }}
      >
        <Icon icon='mdi:storefront-outline' fontSize={18} />
        {collapsed ? null : (
          <>
            <Box sx={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
              <Typography sx={{ fontSize: '0.875rem', lineHeight: '20px', color: 'inherit' }}>View store</Typography>
              <Typography noWrap sx={{ fontSize: '0.75rem', lineHeight: '16px', color: 'text.disabled' }}>
                {host}
              </Typography>
            </Box>
            <Icon icon='mdi:open-in-new' fontSize={16} />
          </>
        )}
      </ButtonBase>
    </Box>
  )
}

export default ViewStoreLink
