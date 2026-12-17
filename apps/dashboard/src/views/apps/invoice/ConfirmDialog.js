// ** MUI Imports
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import DialogContentText from '@mui/material/DialogContentText'

const ConfirmDialog = ({ open, title, children, confirmLabel, color = 'error', busy = false, onConfirm, onClose }) => (
  <Dialog open={open} onClose={busy ? undefined : onClose} maxWidth='xs' fullWidth>
    <DialogTitle>{title}</DialogTitle>
    <DialogContent>
      <DialogContentText>{children}</DialogContentText>
    </DialogContent>
    <DialogActions>
      <Button onClick={onClose} disabled={busy} color='secondary' variant='outlined'>
        Go back
      </Button>
      <Button onClick={onConfirm} disabled={busy} color={color} variant='contained'>
        {confirmLabel}
      </Button>
    </DialogActions>
  </Dialog>
)

export default ConfirmDialog
