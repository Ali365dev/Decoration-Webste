// ** React Imports
import { useEffect, useState, useMemo } from 'react'

// ** MUI Imports
import Box from '@mui/material/Box'
import Grid from '@mui/material/Grid'
import Card from '@mui/material/Card'
import { useTheme } from '@mui/material/styles'
import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'

// ** Third Party Imports
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

// ** Third Party
import axios from 'axios'

/**
 * Products report: top-selling products, modeled on the Recharts bar chart
 * widget shape (views/charts/recharts/RechartsBarChart.js), driven by real
 * Order line-items aggregated by productId.
 */
const ProductsReport = () => {
  const theme = useTheme()
  const [top, setTop] = useState([])

  // Best sellers by revenue over the last 90 days, from the same live query as the dashboard.
  useEffect(() => {
    axios.get('/api/admin/dashboard').then(res => setTop(res.data?.topProducts ?? []))
  }, [])

  const chartData = useMemo(
    () =>
      [...top]
        .sort((a, b) => b.quantity - a.quantity)
        .map(row => ({ name: row.title.length > 22 ? `${row.title.slice(0, 22)}...` : row.title, qty: row.quantity })),
    [top]
  )

  const totalUnitsSold = chartData.reduce((sum, row) => sum + row.qty, 0)

  return (
    <Grid container spacing={6}>
      <Grid item xs={12}>
        <Card>
          <CardHeader title='Top-Selling Products' subheader={`${totalUnitsSold} units sold across the top ${chartData.length} products, last 90 days`} />
          <CardContent>
            <Box sx={{ height: 400 }}>
              <ResponsiveContainer>
                <BarChart data={chartData} layout='vertical' margin={{ left: 40, right: 20 }}>
                  <CartesianGrid strokeDasharray='3 3' stroke={theme.palette.divider} />
                  <XAxis type='number' />
                  <YAxis type='category' dataKey='name' width={160} tick={{ fontSize: 12 }} />
                  <Tooltip formatter={val => [`${val} units`, 'Sold']} />
                  <Bar dataKey='qty' name='Units Sold' fill={theme.palette.primary.main} radius={[0, 8, 8, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Box>
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  )
}

export default ProductsReport
