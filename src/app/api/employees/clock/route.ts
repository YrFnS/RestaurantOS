import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// POST /api/employees/clock - Clock in/out
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { employeeId, action } = body

    if (!employeeId || !action) {
      return NextResponse.json({ error: 'employeeId and action (in/out) are required' }, { status: 400 })
    }

    const employee = await db.employee.findUnique({ where: { id: employeeId } })
    if (!employee) {
      return NextResponse.json({ error: 'Employee not found' }, { status: 404 })
    }

    if (action === 'in') {
      // Check if already clocked in
      const openEntry = await db.timeEntry.findFirst({
        where: { employeeId, clockOut: null },
      })
      if (openEntry) {
        return NextResponse.json({ error: 'Employee already clocked in', timeEntry: openEntry }, { status: 409 })
      }

      const timeEntry = await db.timeEntry.create({
        data: {
          employeeId,
          clockIn: new Date(),
        },
      })
      return NextResponse.json({ message: 'Clocked in', timeEntry }, { status: 201 })
    }

    if (action === 'out') {
      const openEntry = await db.timeEntry.findFirst({
        where: { employeeId, clockOut: null },
        orderBy: { clockIn: 'desc' },
      })
      if (!openEntry) {
        return NextResponse.json({ error: 'No open clock-in entry found' }, { status: 404 })
      }

      const timeEntry = await db.timeEntry.update({
        where: { id: openEntry.id },
        data: { clockOut: new Date() },
      })
      return NextResponse.json({ message: 'Clocked out', timeEntry })
    }

    return NextResponse.json({ error: 'Invalid action. Use "in" or "out"' }, { status: 400 })
  } catch (error) {
    console.error('Error clocking in/out:', error)
    return NextResponse.json({ error: 'Failed to process clock action' }, { status: 500 })
  }
}
