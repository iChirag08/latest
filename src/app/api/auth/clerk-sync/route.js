import { NextResponse } from 'next/server';
import { syncCurrentClerkUser } from '@/lib/clerk-user';

export async function POST() {
  try {
    const user = await syncCurrentClerkUser();
    if (!user) return NextResponse.json({ error: 'Sign in with Clerk to continue.' }, { status: 401 });

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        activeRole: user.activeRole,
        avatarUrl: user.avatarUrl,
        university: user.university,
        department: user.department,
        semester: user.semester,
        isCampusVerified: user.isCampusVerified,
      },
    });
  } catch (error) {
    console.error('Clerk account sync failed:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Could not sync your CampusCraft account.' },
      { status: 500 },
    );
  }
}
