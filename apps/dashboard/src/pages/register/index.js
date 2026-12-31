// ** React Imports
import { useState, Fragment } from 'react'

// ** Next Import
import Link from 'next/link'

// ** MUI Components
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import TextField from '@mui/material/TextField'
import InputLabel from '@mui/material/InputLabel'
import IconButton from '@mui/material/IconButton'
import Box from '@mui/material/Box'
import FormControl from '@mui/material/FormControl'
import FormHelperText from '@mui/material/FormHelperText'
import OutlinedInput from '@mui/material/OutlinedInput'
import { styled } from '@mui/material/styles'
import InputAdornment from '@mui/material/InputAdornment'
import Typography from '@mui/material/Typography'
import CircularProgress from '@mui/material/CircularProgress'

// ** Icon Imports
import Icon from 'src/@core/components/icon'

// ** Third Party Imports
import * as yup from 'yup'
import { useForm, Controller } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'

// ** Hooks
import { useAuth } from 'src/hooks/useAuth'

// ** Configs
import themeConfig from 'src/configs/themeConfig'

// ** Brand
import { Monogram } from 'src/layouts/components/BrandMark'

// ** Layout Import
import BlankLayout from 'src/@core/layouts/BlankLayout'

// ** Styled Components
const TypographyStyled = styled(Typography)(({ theme }) => ({
  fontWeight: 600,
  letterSpacing: '0.18px',
  marginBottom: theme.spacing(1.5)
}))

const schema = yup.object().shape({
  username: yup.string().min(2, 'Name must be at least 2 characters').required('Name is required'),
  email: yup.string().email('Must be a valid email').required('Email is required'),
  password: yup.string().min(8, 'Password must be at least 8 characters').required('Password is required'),
  inviteKey: yup.string().required('Invite key is required')
})

const defaultValues = {
  username: '',
  email: '',
  password: '',
  inviteKey: ''
}

const Register = () => {
  const [showPassword, setShowPassword] = useState(false)
  const [showInviteKey, setShowInviteKey] = useState(false)
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)

  const auth = useAuth()

  const {
    control,
    handleSubmit,
    formState: { errors }
  } = useForm({ defaultValues, mode: 'onBlur', resolver: yupResolver(schema) })

  const onSubmit = data => {
    setServerError('')
    setLoading(true)
    auth.register(
      { username: data.username, email: data.email, password: data.password, inviteKey: data.inviteKey },
      err => {
        setLoading(false)
        const msg = err?.response?.data?.error || 'Registration failed. Please try again.'
        setServerError(msg)
      }
    )
  }

  return (
    <Box className='content-center'>
      <Card sx={{ width: '100%', maxWidth: 450 }}>
        <CardContent sx={{ p: theme => `${theme.spacing(9, 7)} !important` }}>
          <Box sx={{ mb: 8, display: 'flex', alignItems: 'center' }}>
            <Monogram size={36} />
            <Typography sx={{ ml: 2.5, fontSize: '1.25rem', fontWeight: 600, color: 'text.primary' }}>
              {themeConfig.templateName}
            </Typography>
          </Box>
          <Box sx={{ mb: 6 }}>
            <TypographyStyled variant='h5'>Create admin account</TypographyStyled>
            <Typography variant='body2'>You need an invite key from an existing admin.</Typography>
          </Box>

          {serverError && (
            <Alert severity='error' sx={{ mb: 4 }}>
              {serverError}
            </Alert>
          )}

          <form noValidate autoComplete='off' onSubmit={handleSubmit(onSubmit)}>
            <FormControl fullWidth sx={{ mb: 4 }}>
              <Controller
                name='username'
                control={control}
                render={({ field: { value, onChange, onBlur } }) => (
                  <TextField
                    autoFocus
                    label='Full Name'
                    value={value}
                    onBlur={onBlur}
                    onChange={onChange}
                    error={Boolean(errors.username)}
                    placeholder='John Doe'
                  />
                )}
              />
              {errors.username && (
                <FormHelperText sx={{ color: 'error.main' }}>{errors.username.message}</FormHelperText>
              )}
            </FormControl>

            <FormControl fullWidth sx={{ mb: 4 }}>
              <Controller
                name='email'
                control={control}
                render={({ field: { value, onChange, onBlur } }) => (
                  <TextField
                    label='Email'
                    type='email'
                    value={value}
                    onBlur={onBlur}
                    onChange={onChange}
                    error={Boolean(errors.email)}
                    placeholder='admin@decwalls.com'
                  />
                )}
              />
              {errors.email && <FormHelperText sx={{ color: 'error.main' }}>{errors.email.message}</FormHelperText>}
            </FormControl>

            <FormControl fullWidth sx={{ mb: 4 }}>
              <InputLabel error={Boolean(errors.password)}>Password</InputLabel>
              <Controller
                name='password'
                control={control}
                render={({ field: { value, onChange, onBlur } }) => (
                  <OutlinedInput
                    label='Password'
                    value={value}
                    onBlur={onBlur}
                    onChange={onChange}
                    error={Boolean(errors.password)}
                    type={showPassword ? 'text' : 'password'}
                    endAdornment={
                      <InputAdornment position='end'>
                        <IconButton
                          edge='end'
                          onMouseDown={e => e.preventDefault()}
                          onClick={() => setShowPassword(!showPassword)}
                        >
                          <Icon icon={showPassword ? 'mdi:eye-outline' : 'mdi:eye-off-outline'} />
                        </IconButton>
                      </InputAdornment>
                    }
                  />
                )}
              />
              {errors.password && (
                <FormHelperText sx={{ color: 'error.main' }}>{errors.password.message}</FormHelperText>
              )}
            </FormControl>

            <FormControl fullWidth sx={{ mb: 4 }}>
              <InputLabel error={Boolean(errors.inviteKey)}>Invite Key</InputLabel>
              <Controller
                name='inviteKey'
                control={control}
                render={({ field: { value, onChange, onBlur } }) => (
                  <OutlinedInput
                    label='Invite Key'
                    value={value}
                    onBlur={onBlur}
                    onChange={onChange}
                    error={Boolean(errors.inviteKey)}
                    type={showInviteKey ? 'text' : 'password'}
                    placeholder='Provided by your admin'
                    endAdornment={
                      <InputAdornment position='end'>
                        <IconButton
                          edge='end'
                          onMouseDown={e => e.preventDefault()}
                          onClick={() => setShowInviteKey(!showInviteKey)}
                        >
                          <Icon icon={showInviteKey ? 'mdi:eye-outline' : 'mdi:eye-off-outline'} />
                        </IconButton>
                      </InputAdornment>
                    }
                  />
                )}
              />
              {errors.inviteKey && (
                <FormHelperText sx={{ color: 'error.main' }}>{errors.inviteKey.message}</FormHelperText>
              )}
            </FormControl>

            <Button
              fullWidth
              size='large'
              type='submit'
              variant='contained'
              sx={{ mb: 7 }}
              disabled={loading}
              startIcon={loading ? <CircularProgress size={16} color='inherit' /> : null}
            >
              {loading ? 'Creating account…' : 'Sign up'}
            </Button>

            <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' }}>
              <Typography sx={{ mr: 2, color: 'text.secondary' }}>Already have an account?</Typography>
              <Typography href='/login' component={Link} sx={{ color: 'primary.main', textDecoration: 'none' }}>
                Sign in instead
              </Typography>
            </Box>
          </form>
        </CardContent>
      </Card>
    </Box>
  )
}

Register.getLayout = page => <BlankLayout>{page}</BlankLayout>
Register.guestGuard = true

export default Register
