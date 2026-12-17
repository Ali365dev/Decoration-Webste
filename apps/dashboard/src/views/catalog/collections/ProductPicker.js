// ** React Imports
import { useMemo, useState } from 'react'

// ** MUI Imports
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import MenuItem from '@mui/material/MenuItem'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import ButtonBase from '@mui/material/ButtonBase'
import InputAdornment from '@mui/material/InputAdornment'

// ** Icon Imports
import Icon from 'src/@core/components/icon'

// ** Utils Import
import { formatPKR } from 'src/@core/utils/format'
import { squarePhoto } from 'src/utils/photo'

const ProductCard = ({ product, checked, onToggle }) => (
  <ButtonBase
    role='checkbox'
    aria-checked={checked}
    aria-label={product.name}
    onClick={onToggle}
    sx={{
      display: 'block',
      textAlign: 'left',
      borderRadius: 1,
      overflow: 'hidden',
      border: theme => `1px solid ${checked ? theme.palette.primary.main : theme.palette.divider}`,
      boxShadow: theme => (checked ? `0 0 0 1px ${theme.palette.primary.main}` : 'none'),
      '&:focus-visible': { outline: theme => `2px solid ${theme.palette.primary.main}`, outlineOffset: 2 }
    }}
  >
    <Box sx={{ position: 'relative', aspectRatio: '1', bgcolor: 'action.hover' }}>
      {product.images?.[0]?.url ? (
        <Box
          component='img'
          alt=''
          loading='lazy'
          src={squarePhoto(product.images[0].url, 320)}
          sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      ) : null}
      <Checkbox
        checked={checked}
        tabIndex={-1}
        disableRipple
        component='span'
        inputProps={{ 'aria-hidden': true, tabIndex: -1 }}
        sx={{ position: 'absolute', top: 6, left: 6, p: 0.5, borderRadius: 1, pointerEvents: 'none', bgcolor: 'background.paper', '&:hover': { bgcolor: 'background.paper' } }}
      />
    </Box>
    <Box sx={{ p: 2.5 }}>
      <Typography
        variant='body2'
        sx={{ color: 'text.primary', fontWeight: 500, lineHeight: 1.35, minHeight: '2.7em', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}
      >
        {product.name}
      </Typography>
      <Typography variant='body2' sx={{ mt: 1 }}>
        {formatPKR(product.price)}
        {product.status !== 'published' ? ` · ${product.status === 'draft' ? 'Draft' : 'Archived'}` : ''}
      </Typography>
    </Box>
  </ButtonBase>
)

/**
 * Photo gallery for choosing a collection's products. `selectedIds` is the full choice, `onChange` gets the new one.
 * `collections` fills the filter, so products can be copied over from another collection.
 */
const ProductPicker = ({ products, collections, selectedIds, onChange }) => {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')

  // "Selected" keeps showing a product after it is unticked, so a slip can be undone on the spot.
  const [shownSelected, setShownSelected] = useState([])

  // Products already in the collection come first; the order stays put while ticking.
  const [startedWith] = useState(() => new Set(selectedIds))

  const selected = useMemo(() => new Set(selectedIds), [selectedIds])

  const inAnyCollection = useMemo(() => new Set(collections.flatMap(c => c.productIds)), [collections])

  const shown = useMemo(() => {
    const text = search.trim().toLowerCase()

    const from =
      filter === 'selected'
        ? new Set(shownSelected)
        : filter === 'all' || filter === 'none'
          ? null
          : new Set(collections.find(c => c.id === filter)?.productIds)

    const matches = products.filter(
      p =>
        (p.status !== 'archived' || selected.has(p.id) || from?.has(p.id)) &&
        (!text || p.name.toLowerCase().includes(text)) &&
        (filter !== 'none' || !inAnyCollection.has(p.id)) &&
        (!from || from.has(p.id))
    )

    return [...matches.filter(p => startedWith.has(p.id)), ...matches.filter(p => !startedWith.has(p.id))]
  }, [products, collections, search, filter, shownSelected, selected, inAnyCollection, startedWith])

  const allShownSelected = shown.length > 0 && shown.every(p => selected.has(p.id))

  const toggle = id => onChange(selected.has(id) ? selectedIds.filter(x => x !== id) : [...selectedIds, id])

  const toggleShown = () => {
    const ids = new Set(shown.map(p => p.id))
    onChange(
      allShownSelected ? selectedIds.filter(id => !ids.has(id)) : [...selectedIds, ...shown.filter(p => !selected.has(p.id)).map(p => p.id)]
    )
  }

  const changeFilter = value => {
    if (value === 'selected') setShownSelected(selectedIds)
    setFilter(value)
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 3, mb: 3 }}>
        <TextField
          size='small'
          placeholder='Search products'
          value={search}
          onChange={e => setSearch(e.target.value)}
          sx={{ flex: '1 1 200px' }}
          inputProps={{ 'aria-label': 'Search products' }}
          InputProps={{
            startAdornment: (
              <InputAdornment position='start'>
                <Icon icon='mdi:magnify' fontSize={20} />
              </InputAdornment>
            )
          }}
        />
        <TextField select size='small' label='Show' value={filter} onChange={e => changeFilter(e.target.value)} sx={{ flex: '1 1 200px' }}>
          <MenuItem value='all'>All products</MenuItem>
          <MenuItem value='selected'>Selected products</MenuItem>
          <MenuItem value='none'>Not in any collection</MenuItem>
          {collections
            .filter(c => c.productIds.length)
            .map(c => (
              <MenuItem key={c.id} value={c.id}>
                {c.name} ({c.productIds.length})
              </MenuItem>
            ))}
        </TextField>
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2, minHeight: 32 }}>
        <Typography variant='body2' role='status' sx={{ color: 'text.primary', fontWeight: 500 }}>
          {selectedIds.length} selected
        </Typography>
        {shown.length ? (
          <Button size='small' onClick={toggleShown}>
            {allShownSelected ? `Unselect these ${shown.length}` : `Select these ${shown.length}`}
          </Button>
        ) : null}
      </Box>
      <Box sx={{ maxHeight: { xs: 360, md: 440 }, overflowY: 'auto', p: 0.5 }}>
        {shown.length ? (
          <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))' }}>
            {shown.map(p => (
              <ProductCard key={p.id} product={p} checked={selected.has(p.id)} onToggle={() => toggle(p.id)} />
            ))}
          </Box>
        ) : (
          <Typography variant='body2' sx={{ py: 10, textAlign: 'center' }}>
            {products.length ? 'No products match' : 'Loading products…'}
          </Typography>
        )}
      </Box>
    </Box>
  )
}

export default ProductPicker
