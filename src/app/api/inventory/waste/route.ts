import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/inventory/waste - List waste logs
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const ingredientId = searchParams.get('ingredientId')
    const reason = searchParams.get('reason')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    const limit = parseInt(searchParams.get('limit') || '50')

    const where: Record<string, unknown> = {}
    if (ingredientId) where.ingredientId = ingredientId
    if (reason) where.reason = reason
    if (startDate || endDate) {
      const dateFilter: Record<string, Date> = {}
      if (startDate) dateFilter.gte = new Date(startDate)
      if (endDate) dateFilter.lte = new Date(endDate)
      where.date = dateFilter
    }

    const wasteLogs = await db.wasteLog.findMany({
      where,
      orderBy: { date: 'desc' },
      take: limit,
      include: { ingredient: true },
    })
    return NextResponse.json(wasteLogs)
  } catch (error) {
    console.error('Error fetching waste logs:', error)
    return NextResponse.json({ error: 'Failed to fetch waste logs' }, { status: 500 })
  }
}

// POST /api/inventory/waste - Create waste log
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const wasteLog = await db.wasteLog.create({
      data: {
        ingredientId: body.ingredientId,
        quantity: body.quantity,
        reason: body.reason,
        notes: body.notes || null,
        date: body.date ? new Date(body.date) : new Date(),
        employeeId: body.employeeId || null,
      },
      include: { ingredient: true },
    })

    // Deduct from ingredient stock
    await db.ingredient.update({
      where: { id: body.ingredientId },
      data: { quantity: { decrement: body.quantity } },
    })

    return NextResponse.json(wasteLog, { status: 201 })
  } catch (error) {
    console.error('Error creating waste log:', error)
    return NextResponse.json({ error: 'Failed to create waste log' }, { status: 500 })
  }
}
