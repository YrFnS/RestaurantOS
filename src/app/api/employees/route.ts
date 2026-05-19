import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/employees - List employees
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const isActive = searchParams.get('isActive')
    const role = searchParams.get('role')

    const where: Record<string, unknown> = {}
    if (isActive !== null && isActive !== undefined) where.isActive = isActive === 'true'
    if (role) where.role = role

    const employees = await db.employee.findMany({
      where,
      orderBy: { name: 'asc' },
      include: {
        timeEntries: {
          orderBy: { clockIn: 'desc' },
          take: 1,
        },
      },
    })
    return NextResponse.json(employees)
  } catch (error) {
    console.error('Error fetching employees:', error)
    return NextResponse.json({ error: 'Failed to fetch employees' }, { status: 500 })
  }
}

// POST /api/employees - Create employee
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Check for duplicate PIN
    const existing = await db.employee.findUnique({ where: { pin: body.pin } })
    if (existing) {
      return NextResponse.json({ error: 'PIN already in use' }, { status: 409 })
    }

    const employee = await db.employee.create({
      data: {
        name: body.name,
        pin: body.pin,
        role: body.role || 'staff',
        hourlyWage: body.hourlyWage ?? 0,
        isActive: body.isActive ?? true,
        email: body.email || null,
        phone: body.phone || null,
        avatar: body.avatar || null,
      },
    })
    return NextResponse.json(employee, { status: 201 })
  } catch (error) {
    console.error('Error creating employee:', error)
    return NextResponse.json({ error: 'Failed to create employee' }, { status: 500 })
  }
}
