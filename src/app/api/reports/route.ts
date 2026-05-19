import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/reports - Various report data with query params
// ?type=zreport&date=2024-01-15
// ?type=pmix
// ?type=sales&startDate=...&endDate=...
// ?type=labor&date=...
// ?type=inventory
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type') || 'sales'

    switch (type) {
      case 'zreport': {
        const date = searchParams.get('date') || new Date().toISOString().split('T')[0]
        const start = new Date(date)
        start.setHours(0, 0, 0, 0)
        const end = new Date(date)
        end.setHours(23, 59, 59, 999)

        const orders = await db.order.findMany({
          where: {
            createdAt: { gte: start, lte: end },
            status: { in: ['completed'] },
          },
          include: { items: { include: { menuItem: true } }, payments: true },
        })

        const totalSales = orders.reduce((sum, o) => sum + o.total, 0)
        const totalTax = orders.reduce((sum, o) => sum + o.taxAmount, 0)
        const totalTips = orders.reduce((sum, o) => sum + o.tipAmount, 0)
        const totalDiscounts = orders.reduce((sum, o) => sum + o.discountValue, 0)
        const totalServiceCharge = orders.reduce((sum, o) => sum + o.serviceCharge, 0)
        const cashPayments = orders.filter((o) => o.paymentMethod === 'cash')
        const cardPayments = orders.filter((o) => o.paymentMethod === 'card')
        const cashTotal = cashPayments.reduce((sum, o) => sum + o.total, 0)
        const cardTotal = cardPayments.reduce((sum, o) => sum + o.total, 0)
        const orderCount = orders.length
        const avgOrderValue = orderCount > 0 ? totalSales / orderCount : 0

        // Item counts by category
        const itemCounts: Record<string, number> = {}
        orders.forEach((order) => {
          order.items.forEach((item) => {
            const cat = item.menuItem.name
            itemCounts[cat] = (itemCounts[cat] || 0) + item.quantity
          })
        })

        return NextResponse.json({
          date,
          orderCount,
          totalSales,
          totalTax,
          totalTips,
          totalDiscounts,
          totalServiceCharge,
          cashTotal,
          cardTotal,
          avgOrderValue,
          itemCounts,
          orders,
        })
      }

      case 'pmix': {
        // Product mix report - sales by menu item
        const startDate = searchParams.get('startDate')
        const endDate = searchParams.get('endDate')

        const dateFilter: Record<string, Date> = {}
        if (startDate) {
          const s = new Date(startDate)
          s.setHours(0, 0, 0, 0)
          dateFilter.gte = s
        }
        if (endDate) {
          const e = new Date(endDate)
          e.setHours(23, 59, 59, 999)
          dateFilter.lte = e
        }

        const where: Record<string, unknown> = { status: { in: ['completed'] } }
        if (Object.keys(dateFilter).length > 0) {
          where.createdAt = dateFilter
        }

        const orderItems = await db.orderItem.findMany({
          where: {
            order: where,
          },
          include: { menuItem: { include: { category: true } } },
        })

        // Aggregate by menu item
        const pmix: Record<string, {
          menuItemId: string
          name: string
          category: string
          quantity: number
          revenue: number
        }> = {}

        orderItems.forEach((item) => {
          const key = item.menuItemId
          if (!pmix[key]) {
            pmix[key] = {
              menuItemId: item.menuItemId,
              name: item.menuItem.name,
              category: item.menuItem.category?.name || 'Uncategorized',
              quantity: 0,
              revenue: 0,
            }
          }
          pmix[key].quantity += item.quantity
          pmix[key].revenue += item.unitPrice * item.quantity
        })

        return NextResponse.json({
          items: Object.values(pmix).sort((a, b) => b.revenue - a.revenue),
        })
      }

      case 'sales': {
        const startDate = searchParams.get('startDate') || new Date().toISOString().split('T')[0]
        const endDate = searchParams.get('endDate') || startDate
        const groupBy = searchParams.get('groupBy') || 'day' // day, hour, type

        const start = new Date(startDate)
        start.setHours(0, 0, 0, 0)
        const end = new Date(endDate)
        end.setHours(23, 59, 59, 999)

        const orders = await db.order.findMany({
          where: {
            createdAt: { gte: start, lte: end },
            status: { in: ['completed'] },
          },
          orderBy: { createdAt: 'asc' },
        })

        // Group sales
        const grouped: Record<string, { date: string; total: number; count: number }> = {}
        orders.forEach((order) => {
          let key: string
          if (groupBy === 'hour') {
            key = order.createdAt.toISOString().substring(0, 13) // YYYY-MM-DDTHH
          } else if (groupBy === 'type') {
            key = order.type
          } else {
            key = order.createdAt.toISOString().substring(0, 10) // YYYY-MM-DD
          }
          if (!grouped[key]) {
            grouped[key] = { date: key, total: 0, count: 0 }
          }
          grouped[key].total += order.total
          grouped[key].count += 1
        })

        return NextResponse.json({
          startDate,
          endDate,
          groupBy,
          totalSales: orders.reduce((sum, o) => sum + o.total, 0),
          totalOrders: orders.length,
          data: Object.values(grouped),
        })
      }

      case 'labor': {
        const date = searchParams.get('date') || new Date().toISOString().split('T')[0]
        const start = new Date(date)
        start.setHours(0, 0, 0, 0)
        const end = new Date(date)
        end.setHours(23, 59, 59, 999)

        const timeEntries = await db.timeEntry.findMany({
          where: {
            clockIn: { gte: start, lte: end },
          },
          include: { employee: true },
        })

        const laborData = timeEntries.map((entry) => {
          const clockOut = entry.clockOut || new Date()
          const hours = (clockOut.getTime() - entry.clockIn.getTime()) / (1000 * 60 * 60)
          const cost = hours * entry.employee.hourlyWage
          return {
            employeeId: entry.employeeId,
            employeeName: entry.employee.name,
            role: entry.employee.role,
            clockIn: entry.clockIn,
            clockOut: entry.clockOut,
            hours,
            cost,
          }
        })

        const totalHours = laborData.reduce((sum, e) => sum + e.hours, 0)
        const totalCost = laborData.reduce((sum, e) => sum + e.cost, 0)

        return NextResponse.json({
          date,
          totalHours,
          totalCost,
          entries: laborData,
        })
      }

      case 'inventory': {
        const ingredients = await db.ingredient.findMany({
          orderBy: { name: 'asc' },
          include: {
            _count: { select: { wasteLogs: true, purchaseItems: true } },
          },
        })

        const lowStock = ingredients.filter((i) => i.quantity <= i.lowThreshold)
        const totalValue = ingredients.reduce((sum, i) => sum + i.quantity * i.costPerUnit, 0)

        return NextResponse.json({
          totalIngredients: ingredients.length,
          lowStockCount: lowStock.length,
          totalInventoryValue: totalValue,
          lowStockItems: lowStock,
          ingredients,
        })
      }

      default:
        return NextResponse.json({ error: `Unknown report type: ${type}` }, { status: 400 })
    }
  } catch (error) {
    console.error('Error generating report:', error)
    return NextResponse.json({ error: 'Failed to generate report' }, { status: 500 })
  }
}
