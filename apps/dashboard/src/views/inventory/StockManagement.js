// ** React Imports
import { useEffect, useState, useCallback } from 'react'

// ** MUI Imports
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import { DataGrid } from '@mui/x-data-grid'

// ** Third Party Imports
import toast from 'react-hot-toast'

// ** Custom Components Imports
import CustomChip from 'src/@core/components/mui/chip'

// ** Services Import
import { getStock, setStock } from 'src/services/inventory'

const stockColor = stock => {
  if (stock === 0) return 'error'
  if (stock <= 10) return 'warning'

  return 'success'
}

/** One row per size. Editing the Stock cell saves the new total for that size. */
const StockManagement = () => {
  // ** State
  const [rows, setRows] = useState([])

  const fetchStock = useCallback(async () => {
    const data = await getStock()
    setRows(data.stock)
  }, [])

  useEffect(() => {
    fetchStock()
  }, [fetchStock])

  const processRowUpdate = async (newRow, oldRow) => {
    const stock = newRow.stock
    if (stock === oldRow.stock) return oldRow
    if (!Number.isInteger(stock) || stock < 0) {
      toast.error('Stock must be a whole number, 0 or more')

      return oldRow
    }
    const saved = { ...newRow, stock: await setStock(newRow.id, stock) }
    setRows(current => current.map(row => (row.id === saved.id ? saved : row)))
    toast.success(`${saved.productName}: stock is now ${saved.stock}`)

    return saved
  }

  const columns = [
    { flex: 0.1, field: 'sku', minWidth: 120, headerName: 'SKU' },
    { flex: 0.3, field: 'productName', minWidth: 260, headerName: 'Product' },
    {
      flex: 0.15,
      field: 'stock',
      minWidth: 130,
      type: 'number',
      editable: true,
      headerName: 'Stock (editable)',
      renderCell: ({ row }) => (
        <CustomChip size='small' skin='light' color={stockColor(row.stock)} label={`${row.stock} units`} />
      )
    }
  ]

  return (
    <Card>
      <CardHeader title='Stock Management' subheader='Double-click a stock number to change it, then press Enter to save' />
      <Box sx={{ height: 560 }}>
        <DataGrid
          rows={rows}
          columns={columns}
          processRowUpdate={processRowUpdate}
          onProcessRowUpdateError={() => toast.error('Stock was not saved. Please try again.')}
        />
      </Box>
    </Card>
  )
}

export default StockManagement
