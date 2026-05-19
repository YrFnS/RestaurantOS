import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/schedules - List all schedules with employee info
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const employeeId = searchParams.get('employeeId')
    const dayOfWeek = searchParams.get('dayOfWeek')
    const role = searchParams.get('role')

    const where: Record<string, unknown> = {}
    if (employeeId) where.employeeId = employeeId
    if (dayOfWeek !== null) where.dayOfWeek = parseInt(dayOfWeek)
    if (role) where.role = role

    const schedules = await db.schedule.findMany({
      where,
      orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
      include: {
        employee: {
          select: { id: true, name: true, role: true, isActive: true },
        },
      },
    })
    return NextResponse.json({ schedules })
  } catch (error) {
    console.error('Error fetching schedules:', error)
    return NextResponse.json({ error: 'Failed to fetch schedules' }, { status: 500 })
  }
}

// POST /api/schedules - Create a new schedule entry
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    if (!body.employeeId || !body.startTime || !body.endTime || body.dayOfWeek === undefined) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Validate dayOfWeek
    const dayOfWeek = parseInt(body.dayOfWeek)
    if (isNaN(dayOfWeek) || dayOfWeek < 0 || dayOfWeek > 6) {
      return NextResponse.json({ error: 'dayOfWeek must be 0-6' }, { status: 400 })
    }

    // Validate time format
    const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/
    if (!timeRegex.test(body.startTime) || !timeRegex.test(body.endTime)) {
      return NextResponse.json({ error: 'Invalid time format. Use HH:mm' }, { status: 400 })
    }

    const schedule = await db.schedule.create({
      data: {
        employeeId: body.employeeId,
        dayOfWeek,
        startTime: body.startTime,
        endTime: body.endTime,
        role: body.role || 'Server',
      },
      include: {
        employee: {
          select: { id: true, name: true, role: true, isActive: true },
        },
      },
    })
    return NextResponse.json(schedule, { status: 201 })
  } catch (error) {
    console.error('Error creating schedule:', error)
    return NextResponse.json({ error: 'Failed to create schedule' }, { status: 500 })
  }
}
