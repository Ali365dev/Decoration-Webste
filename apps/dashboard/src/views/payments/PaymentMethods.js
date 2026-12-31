// ** React Imports
import { useEffect, useState, useCallback } from 'react'

// ** MUI Imports
import Grid from '@mui/material/Grid'
import Card from '@mui/material/Card'
import Switch from '@mui/material/Switch'
import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import FormControlLabel from '@mui/material/FormControlLabel'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Collapse from '@mui/material/Collapse'
import Divider from '@mui/material/Divider'
import CircularProgress from '@mui/material/CircularProgress'

// ** Third Party Imports
import toast from 'react-hot-toast'

// ** Icon Imports
import Icon from 'src/@core/components/icon'

// ** Custom Components Imports
import CustomAvatar from 'src/@core/components/mui/avatar'

// ** Axios
import axios from 'axios'

const METHOD_META = {
  cod:       { label: 'Cash on Delivery',  icon: 'mdi:cash',               color: 'success', fields: [] },
  bank:      { label: 'Bank Transfer',     icon: 'mdi:bank-outline',        color: 'primary', fields: ['bankName', 'accountTitle', 'accountNumber', 'iban', 'instructions'] },
  jazzcash:  { label: 'JazzCash',          icon: 'mdi:cellphone-nfc',       color: 'warning', fields: ['accountTitle', 'mobileNumber', 'instructions'] },
  easypaisa: { label: 'Easypaisa',         icon: 'mdi:cellphone-nfc',       color: 'info',    fields: ['accountTitle', 'mobileNumber', 'instructions'] },
}

const FIELD_LABELS = {
  bankName:      'Bank Name',
  accountTitle:  'Account Title',
  accountNumber: 'Account Number',
  iban:          'IBAN',
  mobileNumber:  'Mobile Number',
  instructions:  'Instructions for Customer',
}

const DEFAULT_CONFIG = {
  cod:       { enabled: true },
  bank:      { enabled: true, bankName: '', accountTitle: '', accountNumber: '', iban: '', instructions: '' },
  jazzcash:  { enabled: true, accountTitle: '', mobileNumber: '', instructions: '' },
  easypaisa: { enabled: true, accountTitle: '', mobileNumber: '', instructions: '' },
}

/** One line under the method: whether customers are offered it with the settings saved now. */
const shopStatus = (key, cfg, savedCfg, shown) => {
  if (!shown) return null
  if (Boolean(cfg.enabled) !== Boolean(savedCfg?.enabled)) return { text: 'Not saved yet. Press Save to apply.', color: 'text.secondary' }
  if (shown[key]) return { text: 'Customers see this at checkout', color: 'text.primary' }
  if (!cfg.enabled) return { text: 'Hidden from customers', color: 'text.secondary' }

  return {
    text:
      key === 'bank'
        ? 'Not shown to customers: add your own account number and IBAN in Details, then save'
        : 'Not shown to customers: add your own mobile number in Details, then save',
    color: 'error.main'
  }
}

const PaymentMethods = () => {
  const [config, setConfig] = useState(DEFAULT_CONFIG)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  // What the shop has now: the saved settings, and which methods it offers with them
  const [saved, setSaved] = useState({ config: null, shown: null })
  const [expanded, setExpanded] = useState({})

  useEffect(() => {
    axios.get('/api/admin/storefront/payments')
      .then(res => {
        if (res.data?.data) setConfig(prev => ({ ...prev, ...res.data.data }))
        setSaved({ config: res.data?.data ?? null, shown: res.data?.shown ?? null })
      })
      .catch(() => toast.error('Could not load payment settings'))
      .finally(() => setLoading(false))
  }, [])

  const toggleExpand = key => setExpanded(prev => ({ ...prev, [key]: !prev[key] }))

  const toggleEnabled = key => {
    setConfig(prev => ({ ...prev, [key]: { ...prev[key], enabled: !prev[key].enabled } }))
  }

  const handleField = (method, field, value) => {
    setConfig(prev => ({ ...prev, [method]: { ...prev[method], [field]: value } }))
  }

  const handleSave = useCallback(async () => {
    setSaving(true)
    try {
      const res = await axios.put('/api/admin/storefront/payments', config)
      setSaved({ config: res.data?.data ?? null, shown: res.data?.shown ?? null })
      toast.success('Payment settings saved')
    } catch {
      toast.error('Failed to save payment settings')
    } finally {
      setSaving(false)
    }
  }, [config])

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 10 }}>
        <CircularProgress />
      </Box>
    )
  }

  return (
    <Grid container spacing={6}>
      <Grid item xs={12}>
        <Card>
          <CardHeader
            title='Payment Methods'
            subheader='Enable or disable methods and configure their account details shown to customers at checkout'
            action={
              <Button variant='contained' onClick={handleSave} disabled={saving || !saved.config} startIcon={saving ? <CircularProgress size={16} color='inherit' /> : <Icon icon='mdi:content-save-outline' />}>
                Save
              </Button>
            }
          />
          <CardContent>
            <Grid container spacing={4}>
              {Object.entries(METHOD_META).map(([key, meta]) => {
                const cfg = config[key] ?? {}
                const isExpanded = !!expanded[key]
                const hasFields = meta.fields.length > 0
                const status = shopStatus(key, cfg, saved.config?.[key], saved.shown)

                return (
                  <Grid item xs={12} key={key}>
                    <Card variant='outlined'>
                      {/* Header row: avatar + label + toggle + expand arrow */}
                      <CardContent sx={{ pb: hasFields ? 1 : undefined }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                            <CustomAvatar skin='light' color={meta.color} variant='rounded'>
                              <Icon icon={meta.icon} />
                            </CustomAvatar>
                            <Box>
                              <Typography variant='body1' sx={{ fontWeight: 600 }}>{meta.label}</Typography>
                              {status && (
                                <Typography variant='body2' sx={{ color: status.color }}>{status.text}</Typography>
                              )}
                            </Box>
                          </Box>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <FormControlLabel
                              label={cfg.enabled ? 'On' : 'Off'}
                              labelPlacement='start'
                              sx={{ mr: 0 }}
                              control={
                                <Switch
                                  checked={!!cfg.enabled}
                                  onChange={() => toggleEnabled(key)}
                                  sx={{ ml: 1 }}
                                />
                              }
                            />
                            {hasFields && (
                              <Button
                                size='small'
                                variant='text'
                                onClick={() => toggleExpand(key)}
                                endIcon={<Icon icon={isExpanded ? 'mdi:chevron-up' : 'mdi:chevron-down'} />}
                                sx={{ ml: 1, minWidth: 0 }}
                              >
                                Details
                              </Button>
                            )}
                          </Box>
                        </Box>
                      </CardContent>

                      {/* Expandable details form */}
                      {hasFields && (
                        <Collapse in={isExpanded}>
                          <Divider />
                          <CardContent>
                            <Grid container spacing={4}>
                              {meta.fields.map(field => (
                                <Grid item xs={12} sm={field === 'instructions' ? 12 : 6} key={field}>
                                  <TextField
                                    fullWidth
                                    size='small'
                                    label={FIELD_LABELS[field]}
                                    value={cfg[field] ?? ''}
                                    onChange={e => handleField(key, field, e.target.value)}
                                    multiline={field === 'instructions'}
                                    minRows={field === 'instructions' ? 2 : undefined}
                                    placeholder={
                                      field === 'bankName' ? 'e.g. Meezan Bank' :
                                      field === 'accountTitle' ? 'e.g. Dec Walls Pvt Ltd' :
                                      field === 'accountNumber' ? 'e.g. 02601-0101010-7' :
                                      field === 'iban' ? 'e.g. PK36MEZN0001260101010107' :
                                      field === 'mobileNumber' ? 'e.g. 0300-1234567' :
                                      'Instructions shown to customer after selecting this method'
                                    }
                                  />
                                </Grid>
                              ))}
                            </Grid>
                          </CardContent>
                        </Collapse>
                      )}
                    </Card>
                  </Grid>
                )
              })}
            </Grid>
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  )
}

export default PaymentMethods
