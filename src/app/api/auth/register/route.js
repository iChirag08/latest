import prisma from '@/lib/prisma';
import { RegisterSchema } from '@/lib/validations/schemas';
import { checkCampusVerification } from '@/lib/auth/auth-helper';
import { successResponse, errorResponse } from '@/lib/api-response';

export async function POST(req) {
  try {
    const body = await req.json();
    const validated = RegisterSchema.safeParse(body);

    if (!validated.success) {
      return errorResponse('Validation failed', 400, validated.error.format());
    }

    const { email, name, university, department, semester, role } = validated.data;

    if (role === 'ADMIN') {
      return errorResponse('Administrator accounts must be configured by the platform owner.', 403);
    }

    // Check if user already exists
    const existing = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (existing) {
      return errorResponse('An account with this email address already exists.', 409);
    }

    // Verify campus email domain
    const { isVerified, domain } = checkCampusVerification(email);

    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        name,
        role: role,
        activeRole: role === 'CLIENT' ? 'CLIENT' : 'STUDENT',
        university,
        department,
        semester,
        isCampusVerified: isVerified,
        verifiedDomain: domain,
        status: 'ACTIVE',
      },
    });

    // Create student profile if role is student or dual
    if (role === 'STUDENT' || role === 'CLIENT') {
      await prisma.studentProfile.create({
        data: {
          userId: user.id,
          headline: `${department || 'Student'} at ${university}`,
          bio: 'Campus student looking forward to delivering quality project work.',
          availability: 'AVAILABLE',
          experienceLevel: 'INTERMEDIATE',
        },
      });
    }

    return successResponse(
      {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          activeRole: user.activeRole,
          university: user.university,
          isCampusVerified: user.isCampusVerified,
        },
      },
      201
    );
  } catch (err) {
    console.error('Registration error:', err);
    return errorResponse(err.message || 'Internal server error', 500);
  }
}
