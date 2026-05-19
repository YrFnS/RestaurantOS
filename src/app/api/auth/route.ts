import { db } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { pin } = await request.json();

    if (!pin || typeof pin !== 'string') {
      return NextResponse.json({ error: 'PIN is required' }, { status: 400 });
    }

    const employee = await db.employee.findUnique({
      where: { pin },
      include: {
        timeEntries: {
          orderBy: { clockIn: 'desc' },
          take: 1,
        },
      },
    });

    if (!employee) {
      return NextResponse.json({ error: 'Invalid PIN' }, { status: 401 });
    }

    if (!employee.isActive) {
      return NextResponse.json({ error: 'Account deactivated' }, { status: 403 });
    }

    // Check if currently clocked in
    const latestEntry = employee.timeEntries[0];
    const isClockedIn = latestEntry && !latestEntry.clockOut;

    return NextResponse.json({
      employee: {
        id: employee.id,
        name: employee.name,
        pin: employee.pin,
        role: employee.role,
        hourlyWage: employee.hourlyWage,
        isActive: employee.isActive,
        email: employee.email,
        phone: employee.phone,
        avatar: employee.avatar,
        kdsStation: employee.kdsStation,
        isClockedIn,
      },
    });
  } catch (error) {
    console.error('Auth error:', error);
    return NextResponse.json({ error: 'Authentication failed' }, { status: 500 });
  }
}
