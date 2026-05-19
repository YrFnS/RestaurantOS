import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// PUT /api/employees/[id] - Update employee
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    const updateData: Record<string, unknown> = {}
    if (body.name !== undefined) updateData.name = body.name
    if (body.pin !== undefined) {
      // Check for duplicate PIN
      const existing = await db.employee.findFirst({
        where: { pin: body.pin, id: { not: id } },
      })
      if (existing) {
        return NextResponse.json({ error: 'PIN already in use' }, { status: 409 })
      }
      updateData.pin = body.pin
    }
    if (body.role !== undefined) updateData.role = body.role
    if (body.hourlyWage !== undefined) updateData.hourlyWage = body.hourlyWage
    if (body.isActive !== undefined) updateData.isActive = body.isActive
    if (body.email !== undefined) updateData.email = body.email
    if (body.phone !== undefined) updateData.phone = body.phone
    if (body.avatar !== undefined) updateData.avatar = body.avatar

    const employee = await db.employee.update({
      where: { id },
      data: updateData,
      include: {
        timeEntries: {
          orderBy: { clockIn: 'desc' },
          take: 5,
        },
      },
    })
    return NextResponse.json(employee)
  } catch (error) {
    console.error('Error updating employee:', error)
    return NextResponse.json({ error: 'Failed to update employee' }, { status: 500 })
  }
}
