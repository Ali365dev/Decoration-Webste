// Frame prices per size. Rows are frames, columns are the product's sizes.
// An empty cell means the frame is not offered in that size; 0 means it is included.
// A frame with every cell empty (like "No frame") is included in every size.

import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Autocomplete from '@mui/material/Autocomplete'
import IconButton from '@mui/material/IconButton'
import TextField from '@mui/material/TextField'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'

import Icon from 'src/@core/components/icon'

import { STARTER_FRAMES } from './frameRows'

const FramePriceTable = ({ frames, sizes, onChange, frameOptions = [] }) => {
  const columns = `minmax(160px, 1.4fr) repeat(${sizes.length}, minmax(110px, 1fr)) 108px`

  const update = (idx, next) => onChange(frames.map((f, i) => (i === idx ? next : f)))
  const move = (idx, by) => {
    const to = idx + by
    if (to < 0 || to >= frames.length) return
    const next = [...frames]
    const [row] = next.splice(idx, 1)
    next.splice(to, 0, row)
    onChange(next)
  }

  return (
    <Box>
      {frames.length > 0 && (
        <Box sx={{ overflowX: 'auto' }}>
          <Box sx={{ display: 'grid', gridTemplateColumns: columns, gap: 2, minWidth: 'min-content', alignItems: 'center' }}>
            <Typography variant='caption' color='text.secondary'>Frame</Typography>
            {sizes.map(size => (
              <Typography key={size} variant='caption' color='text.secondary' noWrap title={size}>
                {size === 'Default' ? 'Price' : size}
              </Typography>
            ))}
            <Box />

            {frames.map((frame, idx) => (
              <Box key={idx} sx={{ display: 'contents' }}>
                <Autocomplete
                  freeSolo
                  size='small'
                  options={frameOptions.filter(o => o === frame.label || !frames.some(f => f.label === o))}
                  value={frame.label}
                  onInputChange={(_, val) => update(idx, { ...frame, label: val })}
                  renderInput={params => (
                    <TextField
                      {...params}
                      placeholder='e.g. Black'
                      inputProps={{ ...params.inputProps, 'aria-label': `Frame ${idx + 1} name` }}
                    />
                  )}
                />
                {sizes.map(size => (
                  <TextField
                    key={size}
                    size='small'
                    type='number'
                    value={frame.prices?.[size] ?? ''}
                    placeholder='—'
                    onChange={e => update(idx, { ...frame, prices: { ...frame.prices, [size]: e.target.value } })}
                    inputProps={{ min: 0, 'aria-label': `${frame.label || 'Frame'} price for ${size}` }}
                  />
                ))}
                <Box sx={{ display: 'flex' }}>
                  <Tooltip title='Move up'>
                    <span>
                      <IconButton size='small' disabled={idx === 0} onClick={() => move(idx, -1)}>
                        <Icon icon='mdi:arrow-up' fontSize={18} />
                      </IconButton>
                    </span>
                  </Tooltip>
                  <Tooltip title='Move down'>
                    <span>
                      <IconButton size='small' disabled={idx === frames.length - 1} onClick={() => move(idx, 1)}>
                        <Icon icon='mdi:arrow-down' fontSize={18} />
                      </IconButton>
                    </span>
                  </Tooltip>
                  <Tooltip title='Remove'>
                    <IconButton size='small' color='error' onClick={() => onChange(frames.filter((_, i) => i !== idx))}>
                      <Icon icon='mdi:delete-outline' fontSize={18} />
                    </IconButton>
                  </Tooltip>
                </Box>
              </Box>
            ))}
          </Box>
        </Box>
      )}

      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mt: frames.length ? 4 : 0 }}>
        <Button size='small' variant='outlined' startIcon={<Icon icon='mdi:plus' />} onClick={() => onChange([...frames, { label: '', prices: {} }])}>
          Add frame
        </Button>
        {frames.length === 0 && (
          <Button size='small' onClick={() => onChange(STARTER_FRAMES.map(f => ({ ...f, prices: { ...f.prices } })))}>
            Start with No frame
          </Button>
        )}
      </Box>
      <Typography variant='caption' color='text.secondary' sx={{ display: 'block', mt: 3 }}>
        Price is added to the size price. Leave a cell empty when that frame is not sold in that size. A frame with no prices,
        like No frame, is included in every size. Customers pick the first frame unless they change it.
      </Typography>
    </Box>
  )
}

export default FramePriceTable
