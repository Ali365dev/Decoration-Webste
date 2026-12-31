// ** React Imports
import { useEffect, useState, useCallback } from 'react'

// ** MUI Imports
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import Button from '@mui/material/Button'
import CardHeader from '@mui/material/CardHeader'
import { DataGrid } from '@mui/x-data-grid'

// ** Third Party Imports
import toast from 'react-hot-toast'

// ** Icon Imports
import Icon from 'src/@core/components/icon'

// ** Custom Components Imports
import CustomChip from 'src/@core/components/mui/chip'

// ** Services Import
import { getLowStock, addStock } from 'src/services/inventory'

const LowStock = () => {
  const [rows, setRows] = useState([])
  const [savingId, setSavingId] = useState(null)

  const fetchLowStock = useCallback(async () => {
    const data = await getLowStock()
    setRows(data.stock)
  }, [])

  useEffect(() => {
    fetchLowStock()
  }, [fetchLowStock])

  const handleRestock = async row => {
    setSavingId(row.id)
    try {
      const stock = await addStock(row.id, 50)
      toast.success(`${row.productName}: stock is now ${stock}`)

      // Restocked sizes leave this list at once, without a reload that could fail and look like a failed save.
      setRows(current => current.filter(r => r.id !== row.id))
    } catch {
      toast.error('Stock was not saved. Please try again.')
    } finally {
      setSavingId(null)
    }
  }

  const columns = [
    { flex: 0.1, field: 'sku', minWidth: 110, headerName: 'SKU' },
    { flex: 0.3, field: 'productName', minWidth: 240, headerName: 'Product' },
    {
      flex: 0.12,
      field: 'stock',
      minWidth: 110,
      headerName: 'Stock',
      renderCell: ({ row }) => (
        <CustomChip
          size='small'
          skin='light'
          color={row.stock === 0 ? 'error' : 'warning'}
          label={`${row.stock} units`}
        />
      )
    },
    {
      flex: 0.18,
      field: 'actions',
      minWidth: 150,
      sortable: false,
      headerName: 'Actions',
      renderCell: ({ row }) => (
        <Button
          size='small'
          variant='outlined'
          startIcon={<Icon icon='mdi:truck-fast-outline' />}
          disabled={savingId !== null}
          onClick={() => handleRestock(row)}
        >
          Restock +50
        </Button>
      )
    }
  ]

  return (
    <Card>
      <CardHeader
        title='Low Stock'
        subheader='Sizes with 5 or fewer units left'
      />
      <Box sx={{ height: 560 }}>
        <DataGrid rows={rows} columns={columns} />
      </Box>
    </Card>
  )
}

export default LowStock
