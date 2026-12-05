// Catalog → Attributes. The owner defines the values once per product type (size names, frame
// names, and each detail field's values), then picks them on products. Values typed on a product
// that are not listed yet are added here automatically when the product is saved.

import { useEffect, useMemo, useState } from 'react'
import Box from '@mui/material/Box'
import Tab from '@mui/material/Tab'
import Card from '@mui/material/Card'
import Grid from '@mui/material/Grid'
import Tabs from '@mui/material/Tabs'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Divider from '@mui/material/Divider'
import CardHeader from '@mui/material/CardHeader'
import Typography from '@mui/material/Typography'
import CardContent from '@mui/material/CardContent'
import CircularProgress from '@mui/material/CircularProgress'
import toast from 'react-hot-toast'

import { getAttributes, saveAttributes } from 'src/services/attributes'
import { apiError } from 'src/services/products'
import ValueList from './ValueList'

const AttributeLibrary = () => {
  const [types, setTypes] = useState([])
  const [saved, setSaved] = useState(null)
  const [working, setWorking] = useState(null)
  const [active, setActive] = useState('wall_art')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    getAttributes()
      .then(({ library, types: t }) => {
        setTypes(t)
        setSaved(library)
        setWorking(library)
      })
      .catch(err => setError(apiError(err)))
  }, [])

  const dirty = useMemo(() => Boolean(saved && working) && JSON.stringify(saved) !== JSON.stringify(working), [saved, working])

  const type = types.find(t => t.key === active)
  const lists = working?.[active]

  const setList = (path, values) =>
    setWorking(w => {
      const current = w[active]
      const next = path === 'sizes' || path === 'frames'
        ? { ...current, [path]: values }
        : { ...current, specs: { ...current.specs, [path]: values } }

      return { ...w, [active]: next }
    })

  const save = async () => {
    setSaving(true)
    try {
      const library = await saveAttributes(working)
      setSaved(library)
      setWorking(library)
      toast.success('Attributes saved')
    } catch (err) {
      toast.error(apiError(err))
    } finally {
      setSaving(false)
    }
  }

  if (error) return <Alert severity='error'>{error}</Alert>
  if (!working || !type) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 12 }}>
        <CircularProgress />
      </Box>
    )
  }

  return (
    <Card>
      <CardHeader
        title='Attributes'
        subheader='Set up the choices for each product type once, then pick them on products. New values typed on a product are added here when it is saved.'
        action={
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Button variant='outlined' color='secondary' disabled={!dirty || saving} onClick={() => setWorking(saved)}>
              Discard changes
            </Button>
            <Button variant='contained' disabled={!dirty || saving} onClick={save}>
              {saving ? 'Saving…' : 'Save'}
            </Button>
          </Box>
        }
      />
      <Tabs value={active} onChange={(_, v) => setActive(v)} variant='scrollable' scrollButtons='auto' sx={{ px: 5 }}>
        {types.map(t => <Tab key={t.key} value={t.key} label={t.label} />)}
      </Tabs>
      <Divider />
      <CardContent>
        <Grid container spacing={6}>
          <Grid item xs={12} md={6}>
            <ValueList
              label={`${type.defaultOptionLabel} names`}
              hint='The sizes or sets you sell this type in, like 16x20 in or King. Prices and stock are set on each product.'
              values={lists.sizes}
              onChange={v => setList('sizes', v)}
            />
          </Grid>
          {type.addonGroups.includes('Frame') ? (
            <Grid item xs={12} md={6}>
              <ValueList
                label='Frames'
                hint='Frame names offered on this type. Prices per size are set on each product.'
                values={lists.frames}
                onChange={v => setList('frames', v)}
              />
            </Grid>
          ) : null}
          <Grid item xs={12}>
            <Divider />
            <Typography variant='h6' sx={{ mt: 4 }}>Details</Typography>
            <Typography variant='body2' color='text.secondary'>Shown under Description on the product page.</Typography>
          </Grid>
          {type.specs.map(field => (
            <Grid item xs={12} md={6} key={field.key}>
              <ValueList label={field.label} hint={field.hint} values={lists.specs[field.key] ?? []} onChange={v => setList(field.key, v)} />
            </Grid>
          ))}
        </Grid>
      </CardContent>
    </Card>
  )
}

export default AttributeLibrary
