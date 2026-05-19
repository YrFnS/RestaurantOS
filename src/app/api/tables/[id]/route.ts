import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// PUT /api/tables/[id] - Update table (status, position, merge)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    const updateData: Record<string, unknown> = {}
    if (body.number !== undefined) updateData.number = body.number
    if (body.capacity !== undefined) updateData.capacity = body.capacity
    if (body.shape !== undefined) updateData.shape = body.shape
    if (body.x !== undefined) updateData.x = body.x
    if (body.y !== undefined) updateData.y = body.y
    if (body.width !== undefined) updateData.width = body.width
    if (body.height !== undefined) updateData.height = body.height
    if (body.status !== undefined) updateData.status = body.status
    if (body.section !== undefined) updateData.section = body.section
    if (body.mergedWith !== undefined) updateData.mergedWith = body.mergedWith

    // Handle merge: if merging tables, update both
    if (body.mergeWith && body.mergeAction === 'merge') {
      await db.restaurantTable.update({
        where: { id: body.mergeWith },
        data: { mergedWith: id, status: 'occupied' },
      })
      updateData.mergedWith = body.mergeWith
    }

    // Handle unmerge
    if (body.mergeAction === 'unmerge') {
      const table = await db.restaurantTable.findUnique({ where: { id } })
      if (table?.mergedWith) {
        await db.restaurantTable.update({
          where: { id: table.mergedWith },
          data: { mergedWith: null },
        })
      }
      updateData.mergedWith = null
    }

    const table = await db.restaurantTable.update({
      where: { id },
      data: updateData,
      include: {
        orders: {
          where: { status: { notIn: ['completed', 'cancelled'] } },
        },
        reservations: {
          where: { status: { in: ['confirmed'] } },
          orderBy: { dateTime: 'asc' },
          take: 1,
        },
      },
    })

    return NextResponse.json(table)
  } catch (error) {
    console.error('Error updating table:', error)
    return NextResponse.json({ error: 'Failed to update table' }, { status: 500 })
  }
}
