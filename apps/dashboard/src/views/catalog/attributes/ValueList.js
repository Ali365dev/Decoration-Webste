// One editable list of values: chips you can remove, and a box to add more (Enter or comma adds).

import { useState } from 'react'
import Box from '@mui/material/Box'
import Chip from '@mui/material/Chip'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'

const ValueList = ({ label, hint, values, onChange }) => {
  const [draft, setDraft] = useState('')

  const add = () => {
    const parts = draft.split(',').map(v => v.trim()).filter(Boolean)
    if (!parts.length) return
    const next = [...values]
    for (const part of parts) if (!next.some(v => v.toLowerCase() === part.toLowerCase())) next.push(part)
    onChange(next)
    setDraft('')
  }

  return (
    <Box>
      <Typography variant='subtitle2' sx={{ mb: 1 }}>{label}</Typography>
      {hint ? <Typography variant='caption' color='text.secondary' sx={{ display: 'block', mb: 2 }}>{hint}</Typography> : null}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mb: 2 }}>
        {values.length ? (
          values.map(v => <Chip key={v} label={v} onDelete={() => onChange(values.filter(x => x !== v))} />)
        ) : (
          <Typography variant='body2' color='text.disabled'>No values yet</Typography>
        )}
      </Box>
      <TextField
        size='small'
        fullWidth
        value={draft}
        placeholder='Type a value and press Enter'
        inputProps={{ maxLength: 60, 'aria-label': `Add a value to ${label}` }}
        onChange={e => setDraft(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault()
            add()
          }
        }}
        onBlur={add}
      />
    </Box>
  )
}

export default ValueList
