import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// PUT /api/schedules/[id] - Update a schedule entry
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    const updateData: Record<string, unknown> = {}
    if (body.employeeId !== undefined) updateData.employeeId = body.employeeId
    if (body.dayOfWeek !== undefined) {
      const dayOfWeek = parseInt(body.dayOfWeek)
      if (isNaN(dayOfWeek) || dayOfWeek < 0 || dayOfWeek > 6) {
        return NextResponse.json({ error: 'dayOfWeek must be 0-6' }, { status: 400 })
      }
      updateData.dayOfWeek = dayOfWeek
    }
    if (body.startTime !== undefined) {
      const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/
      if (!timeRegex.test(body.startTime)) {
        return NextResponse.json({ error: 'Invalid startTime format. Use HH:mm' }, { status: 400 })
      }
      updateData.startTime = body.startTime
    }
    if (body.endTime !== undefined) {
      const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/
      if (!timeRegex.test(body.endTime)) {
        return NextResponse.json({ error: 'Invalid endTime format. Use HH:mm' }, { status: 400 })
      }
      updateData.endTime = body.endTime
    }
    if (body.role !== undefined) updateData.role = body.role

    const schedule = await db.schedule.update({
      where: { id },
      data: updateData,
      include: {
        employee: {
          select: { id: true, name: true, role: true, isActive: true },
        },
      },
    })
    return NextResponse.json(schedule)
  } catch (error) {
    console.error('Error updating schedule:', error)
    return NextResponse.json({ error: 'Failed to update schedule' }, { status: 500 })
  }
}

// DELETE /api/schedules/[id] - Delete a schedule entry
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    await db.schedule.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting schedule:', error)
    return NextResponse.json({ error: 'Failed to delete schedule' }, { status: 500 })
  }
}
