import prisma from '@/lib/prisma';
import { LoginSchema } from '@/lib/validations/schemas';
import { successResponse, errorResponse } from '@/lib/api-response';

export async function POST(req) {
  try {
    const body = await req.json();
    const validated = LoginSchema.safeParse(body);

    if (!validated.success) {
      return errorResponse('Validation failed', 400, validated.error.format());
    }

    const { email } = validated.data;

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: {
        studentProfile: true,
      },
    });

    if (!user) {
      return errorResponse('Invalid email or password credentials.', 401);
    }

    if (user.status === 'SUSPENDED') {
      return errorResponse('This account has been suspended by an administrator.', 403);
    }

    return successResponse({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        activeRole: user.activeRole,
        avatarUrl: user.avatarUrl,
        university: user.university,
        department: user.department,
        isCampusVerified: user.isCampusVerified,
        studentProfile: user.studentProfile,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    return errorResponse(err.message || 'Internal server error', 500);
  }
}
