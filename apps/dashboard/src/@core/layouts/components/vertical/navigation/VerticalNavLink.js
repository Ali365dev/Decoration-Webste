// ** Next Imports
import Link from 'next/link'
import { useRouter } from 'next/router'

// ** MUI Imports
import ListItem from '@mui/material/ListItem'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemButton from '@mui/material/ListItemButton'

// ** Configs Import
import themeConfig from 'src/configs/themeConfig'

// ** Custom Components Imports
import UserIcon from 'src/layouts/components/UserIcon'
import Translations from 'src/layouts/components/Translations'
import CanViewNavLink from 'src/layouts/components/acl/CanViewNavLink'

// ** Util Import
import { isLinkActive } from 'src/@core/layouts/utils'

// ** Shared row styles
import { CountTag, ICON_SIZE, collapsedPad, rowButtonSx, rowLabelSx } from './navRow'

const VerticalNavLink = ({
  item,
  parent,
  navHover,
  settings,
  navVisible,
  isSubToSub,
  collapsedNavWidth,
  toggleNavVisibility,
  navigationBorderWidth
}) => {
  // ** Hooks
  const router = useRouter()

  // ** Vars
  const { navCollapsed } = settings
  const collapsed = navCollapsed && !navHover
  const active = isLinkActive(router.asPath, item.path)

  // Nested links have no icon or bullet; their labels line up with the parent's label (12 + 18 + 10 = 40px).
  const isChild = Boolean(parent)

  return (
    <CanViewNavLink navLink={item}>
      <ListItem
        disablePadding
        className='nav-link'
        disabled={item.disabled || false}
        sx={{ mt: 0.5, px: isChild ? '0 !important' : `${collapsed ? 8 : 12}px !important` }}
      >
        <ListItemButton
          component={Link}
          {...(item.disabled && { tabIndex: -1 })}
          className={active ? 'active' : ''}
          aria-current={active ? 'page' : undefined}
          href={item.path === undefined ? '/' : `${item.path}`}
          {...(item.openInNewTab ? { target: '_blank' } : null)}
          onClick={e => {
            if (item.path === undefined) {
              e.preventDefault()
              e.stopPropagation()
            }
            if (navVisible) {
              toggleNavVisibility()
            }
          }}
          sx={{
            ...rowButtonSx,
            ...(item.disabled ? { pointerEvents: 'none' } : { cursor: 'pointer' }),
            pr: collapsed ? collapsedPad(collapsedNavWidth, navigationBorderWidth) : 3,
            pl: collapsed ? collapsedPad(collapsedNavWidth, navigationBorderWidth) : isChild ? 10 : 3
          }}
        >
          {isChild || isSubToSub ? null : (
            <ListItemIcon
              sx={{
                minWidth: 0,
                mr: collapsed ? 0 : 2.5,
                color: active ? 'primary.main' : 'text.secondary',
                '& svg': { fontSize: `${ICON_SIZE}px` }
              }}
            >
              <UserIcon icon={item.icon} />
            </ListItemIcon>
          )}

          <Box
            sx={{
              minWidth: 0,
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              gap: 2,
              justifyContent: 'space-between',
              opacity: collapsed ? 0 : 1,
              transition: 'opacity .15s ease',
              ...(isSubToSub ? { ml: 4 } : {})
            }}
          >
            <Typography
              noWrap={themeConfig.menuTextTruncate || collapsed}
              sx={{
                ...rowLabelSx,
                fontWeight: active ? 500 : 400,
                color: active || !isChild ? 'text.primary' : 'text.secondary'
              }}
            >
              <Translations text={item.title} />
            </Typography>
            <CountTag value={item.badgeContent} />
          </Box>
        </ListItemButton>
      </ListItem>
    </CanViewNavLink>
  )
}

export default VerticalNavLink
