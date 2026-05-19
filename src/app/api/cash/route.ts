import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/cash - List cash entries
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type')
    const employeeId = searchParams.get('employeeId')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    const limit = parseInt(searchParams.get('limit') || '50')

    const where: Record<string, unknown> = {}
    if (type) where.type = type
    if (employeeId) where.employeeId = employeeId
    if (startDate || endDate) {
      const dateFilter: Record<string, Date> = {}
      if (startDate) dateFilter.gte = new Date(startDate)
      if (endDate) dateFilter.lte = new Date(endDate)
      where.createdAt = dateFilter
    }

    const entries = await db.cashDrawerEntry.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: { employee: true },
    })

    // Calculate running balance
    const allEntries = await db.cashDrawerEntry.findMany({
      orderBy: { createdAt: 'asc' },
    })
    let balance = 0
    allEntries.forEach((entry) => {
      if (entry.type === 'payin' || entry.type === 'sale') {
        balance += entry.amount
      } else {
        balance -= entry.amount
      }
    })

    return NextResponse.json({ entries, balance })
  } catch (error) {
    console.error('Error fetching cash entries:', error)
    return NextResponse.json({ error: 'Failed to fetch cash entries' }, { status: 500 })
  }
}

// POST /api/cash - Create cash entry (payin/payout/drop)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    if (!body.employeeId || !body.type || body.amount === undefined) {
      return NextResponse.json(
        { error: 'employeeId, type, and amount are required' },
        { status: 400 }
      )
    }

    const validTypes = ['payin', 'payout', 'drop', 'sale', 'refund']
    if (!validTypes.includes(body.type)) {
      return NextResponse.json(
        { error: `Invalid type. Must be one of: ${validTypes.join(', ')}` },
        { status: 400 }
      )
    }

    const entry = await db.cashDrawerEntry.create({
      data: {
        employeeId: body.employeeId,
        type: body.type,
        amount: body.amount,
        note: body.note || null,
      },
      include: { employee: true },
    })
    return NextResponse.json(entry, { status: 201 })
  } catch (error) {
    console.error('Error creating cash entry:', error)
    return NextResponse.json({ error: 'Failed to create cash entry' }, { status: 500 })
  }
}
