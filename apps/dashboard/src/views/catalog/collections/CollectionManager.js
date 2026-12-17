// ** React Imports
import { useEffect, useState, useCallback } from 'react'

// ** MUI Imports
import Grid from '@mui/material/Grid'
import Card from '@mui/material/Card'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import TextField from '@mui/material/TextField'
import CardHeader from '@mui/material/CardHeader'
import IconButton from '@mui/material/IconButton'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Paper from '@mui/material/Paper'
import Table from '@mui/material/Table'
import TableRow from '@mui/material/TableRow'
import TableHead from '@mui/material/TableHead'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import InputAdornment from '@mui/material/InputAdornment'
import MenuItem from '@mui/material/MenuItem'
import DialogContentText from '@mui/material/DialogContentText'

// ** Third Party Imports
import toast from 'react-hot-toast'

// ** Icon Imports
import Icon from 'src/@core/components/icon'

// ** Custom Components Imports
import CustomChip from 'src/@core/components/mui/chip'
import CustomAvatar from 'src/@core/components/mui/avatar'

// ** Local Imports
import ProductPicker from './ProductPicker'
import { squarePhoto } from 'src/utils/photo'

// ** Services Import
import { getCollections, createCollection, updateCollection, deleteCollection } from 'src/services/collections'
import { apiError, applyTags, getProducts } from 'src/services/products'
import OptionsMenu from 'src/@core/components/option-menu'
import SaleDialog from 'src/views/catalog/products/SaleDialog'
import ConfirmDialog from 'src/views/apps/invoice/ConfirmDialog'

// The store fills these pages itself and ignores the products chosen here.
const SELF_FILLING = {
  'new-in': 'This page fills itself with every product marked as new',
  sale: 'This page fills itself with every product on sale'
}

/**
 * Collections screen: table + "create collection" dialog, modeled on the
 * DialogCreateApp.js shape (a dialog that collects the name, description and
 * status, with a photo gallery for choosing the products).
 */
const CollectionManager = () => {
  // ** State
  const [collections, setCollections] = useState([])
  const [allCollections, setAllCollections] = useState([])
  const [products, setProducts] = useState([])
  const [searchValue, setSearchValue] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deletingCollection, setDeletingCollection] = useState(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [productIds, setProductIds] = useState([])
  const [status, setStatus] = useState('published')
  const [saving, setSaving] = useState(false)
  const [saleTarget, setSaleTarget] = useState(null)
  const [newTarget, setNewTarget] = useState(null)
  const [savingNew, setSavingNew] = useState(false)

  const fetchCollections = useCallback(async () => {
    const data = await getCollections({ q: searchValue })
    setCollections(data.collections)
    setAllCollections(data.allData)
  }, [searchValue])

  useEffect(() => {
    fetchCollections()
  }, [fetchCollections])

  useEffect(() => {
    getProducts()
      .then(data => setProducts(data.allData))
      .catch(err => toast.error(apiError(err)))
  }, [])

  const selfFilling = Boolean(editing && SELF_FILLING[editing.slug])

  const openAddDialog = () => {
    setEditing(null)
    setName('')
    setDescription('')
    setProductIds([])
    setStatus('published')
    setDialogOpen(true)
  }

  const openEditDialog = collection => {
    setEditing(collection)
    setName(collection.name)
    setDescription(collection.description)
    setProductIds(collection.productIds)
    setStatus(collection.status)
    setDialogOpen(true)
  }

  const handleSave = async () => {
    if (!name.trim()) {
      toast.error('Collection name is required')

      return
    }
    setSaving(true)
    try {
      const data = { name, description, status, productIds }
      if (editing) {
        await updateCollection(editing.id, data)
        toast.success('Collection saved')
      } else {
        await createCollection(data)
        toast.success('Collection created')
      }
      setDialogOpen(false)
      fetchCollections()
    } catch (err) {
      toast.error(apiError(err))
    } finally {
      setSaving(false)
    }
  }

  const saveNew = async () => {
    setSavingNew(true)
    try {
      const { updated } = await applyTags({ action: 'new', isNew: newTarget.isNew, collectionId: newTarget.collection.id })
      toast.success(newTarget.isNew ? `${updated} products marked as new` : `New tag removed from ${updated} products`)
      setNewTarget(null)
      fetchCollections()
    } catch (err) {
      toast.error(apiError(err))
    } finally {
      setSavingNew(false)
    }
  }

  const handleDelete = collection => {
    setDeletingCollection(collection)
    setDeleteDialogOpen(true)
  }

  const confirmDelete = async () => {
    if (!deletingCollection) return
    try {
      await deleteCollection(deletingCollection.id)
      toast.success(`${deletingCollection.name} deleted`)
      setDeleteDialogOpen(false)
      setDeletingCollection(null)
      fetchCollections()
    } catch (err) {
      toast.error(apiError(err))
    }
  }

  return (
    <Grid container spacing={6}>
      <Grid item xs={12}>
        <Card>
          <CardHeader
            title='Collections'
            action={
              <Button variant='contained' startIcon={<Icon icon='mdi:plus' />} onClick={openAddDialog}>
                Create Collection
              </Button>
            }
          />
          <Box sx={{ px: 5, pb: 4 }}>
            <TextField
              size='small'
              placeholder='Search collections…'
              value={searchValue}
              onChange={e => setSearchValue(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position='start'>
                    <Icon icon='mdi:magnify' fontSize={20} />
                  </InputAdornment>
                )
              }}
            />
          </Box>
          <TableContainer component={Paper} sx={{ boxShadow: 'none' }}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Name</TableCell>
                  <TableCell>Description</TableCell>
                  <TableCell align='right'>Products</TableCell>
                  <TableCell>Tags</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align='right'>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {collections.map(collection => (
                  <TableRow key={collection.id}>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <CustomAvatar
                          src={squarePhoto(collection.thumbnailUrl)}
                          skin='light'
                          color='secondary'
                          variant='rounded'
                          sx={{ width: 64, height: 64, flexShrink: 0 }}
                        >
                          <Icon icon='mdi:folder-multiple-image' />
                        </CustomAvatar>
                        <Typography variant='body2' sx={{ fontWeight: 600, color: 'text.primary' }}>
                          {collection.name}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell sx={{ maxWidth: 320 }}>{collection.description}</TableCell>
                    <TableCell align='right'>{SELF_FILLING[collection.slug] ? 'Automatic' : collection.productCount}</TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                        {collection.onSaleCount ? (
                          <CustomChip size='small' skin='light' color='error' label={`${collection.onSaleCount} on sale`} />
                        ) : null}
                        {collection.newCount ? (
                          <CustomChip size='small' skin='light' color='info' label={`${collection.newCount} new`} />
                        ) : null}
                      </Box>
                    </TableCell>
                    <TableCell>
                      <CustomChip
                        size='small'
                        skin='light'
                        color={collection.status === 'published' ? 'success' : 'secondary'}
                        label={collection.status}
                        sx={{ textTransform: 'capitalize' }}
                      />
                    </TableCell>
                    <TableCell align='right' sx={{ whiteSpace: 'nowrap' }}>
                      <IconButton size='small' onClick={() => openEditDialog(collection)}>
                        <Icon icon='mdi:pencil-outline' fontSize={18} />
                      </IconButton>
                      <IconButton size='small' onClick={() => handleDelete(collection)}>
                        <Icon icon='mdi:delete-outline' fontSize={18} />
                      </IconButton>
                      <OptionsMenu
                        iconProps={{ fontSize: 18 }}
                        iconButtonProps={{ size: 'small', disabled: !collection.productCount, 'aria-label': `Sale and New for ${collection.name}` }}
                        menuProps={{ sx: { '& .MuiMenuItem-root svg': { mr: 2 } } }}
                        options={[
                          {
                            text: collection.onSaleCount ? 'Change or end sale' : 'Put on sale',
                            icon: <Icon icon='mdi:sale-outline' fontSize={20} />,
                            menuItemProps: {
                              onClick: () =>
                                setSaleTarget({
                                  name: collection.name,
                                  count: collection.productCount,
                                  onSale: collection.onSaleCount > 0,
                                  collectionId: collection.id
                                })
                            }
                          },
                          ...(collection.newCount < collection.productCount
                            ? [
                                {
                                  text: 'Mark all as new',
                                  icon: <Icon icon='mdi:tag-outline' fontSize={20} />,
                                  menuItemProps: { onClick: () => setNewTarget({ collection, isNew: true }) }
                                }
                              ]
                            : []),
                          ...(collection.newCount
                            ? [
                                {
                                  text: 'Remove New tags',
                                  icon: <Icon icon='mdi:tag-off-outline' fontSize={20} />,
                                  menuItemProps: { onClick: () => setNewTarget({ collection, isNew: false }) }
                                }
                              ]
                            : [])
                        ]}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      </Grid>
      <Dialog open={dialogOpen} onClose={saving ? undefined : () => setDialogOpen(false)} maxWidth='md' fullWidth>
        <DialogTitle>{editing ? 'Edit Collection' : 'Create Collection'}</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            autoFocus
            label='Collection Name'
            value={name}
            onChange={e => setName(e.target.value)}
            sx={{ mb: 4, mt: 2 }}
          />
          <TextField
            fullWidth
            multiline
            minRows={2}
            label='Description'
            value={description}
            onChange={e => setDescription(e.target.value)}
            sx={{ mb: 4 }}
          />
          <TextField
            select
            fullWidth
            label='Status'
            value={status}
            onChange={e => setStatus(e.target.value)}
            helperText={status === 'published' ? 'Shoppers can open this collection' : 'Hidden from shoppers'}
            sx={{ mb: 4 }}
          >
            <MenuItem value='published'>Published</MenuItem>
            <MenuItem value='draft'>Draft</MenuItem>
          </TextField>
          {selfFilling ? (
            <Typography variant='body2'>{SELF_FILLING[editing.slug]}</Typography>
          ) : (
            <ProductPicker
              key={editing?.id ?? 'new'}
              products={products}
              collections={allCollections.filter(c => c.id !== editing?.id)}
              selectedIds={productIds}
              onChange={setProductIds}
            />
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)} disabled={saving} color='secondary'>
            Cancel
          </Button>
          <Button variant='contained' disabled={saving} onClick={handleSave}>
            Save
          </Button>
        </DialogActions>
      </Dialog>
      <SaleDialog target={saleTarget} onClose={() => setSaleTarget(null)} onDone={fetchCollections} />
      <ConfirmDialog
        open={Boolean(newTarget)}
        color='primary'
        busy={savingNew}
        title={newTarget?.isNew ? 'Mark collection as new' : 'Remove New tags'}
        confirmLabel={newTarget?.isNew ? 'Mark as new' : 'Remove tags'}
        onConfirm={saveNew}
        onClose={() => setNewTarget(null)}
      >
        {newTarget?.isNew
          ? `All ${newTarget.collection.productCount} products in ${newTarget.collection.name} get a New tag and appear on the New In page.`
          : `${newTarget?.collection.newCount} products in ${newTarget?.collection.name} lose their New tag and leave the New In page.`}
      </ConfirmDialog>
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)} maxWidth='xs' fullWidth>
        <DialogTitle>Delete Collection</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete <strong>{deletingCollection?.name}</strong>? This cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)} color='secondary'>
            Cancel
          </Button>
          <Button variant='contained' color='error' onClick={confirmDelete}>
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Grid>
  )
}

export default CollectionManager
