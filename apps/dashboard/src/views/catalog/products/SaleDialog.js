// ** React Imports
import { useEffect, useState } from 'react'

// ** MUI Imports
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import TextField from '@mui/material/TextField'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import InputAdornment from '@mui/material/InputAdornment'
import DialogContentText from '@mui/material/DialogContentText'

// ** Third Party Imports
import toast from 'react-hot-toast'

// ** Services Import
import { apiError, applyTags } from 'src/services/products'
import { formatPKR } from 'src/@core/utils/format'

const countText = n => `${n} ${n === 1 ? 'product' : 'products'}`

/**
 * Puts products on sale by a percentage, or ends their sale.
 * `target` is `{ name, count, onSale, price?, collectionId | productIds }`, or null when closed.
 */
const SaleDialog = ({ target, onClose, onDone }) => {
  const [percent, setPercent] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (target) setPercent('')
  }, [target])

  const value = Number(percent)
  const valid = Number.isInteger(value) && value >= 1 && value <= 90
  const price = target?.price || 1000

  const run = async (body, message) => {
    setBusy(true)
    try {
      const { updated } = await applyTags({
        ...body,
        ...(target.collectionId ? { collectionId: target.collectionId } : { productIds: target.productIds })
      })
      toast.success(message(updated))
      onClose()
      onDone()
    } catch (err) {
      toast.error(apiError(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={Boolean(target)} onClose={busy ? undefined : onClose} maxWidth='xs' fullWidth>
      <DialogTitle>Sale: {target?.name}</DialogTitle>
      <DialogContent>
        <DialogContentText sx={{ mb: 4 }}>
          {target?.count === 1
            ? 'The discount is taken off the full price, for every size.'
            : `This changes the price of ${countText(target?.count ?? 0)}. The discount is taken off each full price, for every size.`}
        </DialogContentText>
        <TextField
          fullWidth
          autoFocus
          type='number'
          label='Discount'
          value={percent}
          error={percent !== '' && !valid}
          onChange={e => setPercent(e.target.value)}
          inputProps={{ min: 1, max: 90, step: 1 }}
          InputProps={{ endAdornment: <InputAdornment position='end'>%</InputAdornment> }}
          helperText={
            valid
              ? `${target?.price ? '' : 'Example: '}${formatPKR(price)} becomes ${formatPKR(Math.max(1, Math.floor((price * (100 - value)) / 100)))}`
              : 'A whole number from 1 to 90'
          }
        />
      </DialogContent>
      <DialogActions>
        {target?.onSale ? (
          <Button
            color='error'
            disabled={busy}
            sx={{ mr: 'auto' }}
            onClick={() => run({ action: 'end-sale' }, n => `Sale ended, full price is back on ${countText(n)}`)}
          >
            End sale
          </Button>
        ) : null}
        <Button onClick={onClose} disabled={busy} color='secondary'>
          Cancel
        </Button>
        <Button
          variant='contained'
          disabled={busy || !valid}
          onClick={() => run({ action: 'discount', percent: value }, n => `${value}% off ${countText(n)}`)}
        >
          Put on sale
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default SaleDialog
