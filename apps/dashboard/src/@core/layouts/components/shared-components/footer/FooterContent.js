// ** MUI Imports
import Typography from '@mui/material/Typography'

// ** Config
import themeConfig from 'src/configs/themeConfig'

const FooterContent = () => (
  <Typography variant='body2'>{`© ${new Date().getFullYear()} ${themeConfig.templateName}`}</Typography>
)

export default FooterContent
