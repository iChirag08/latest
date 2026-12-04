import { z } from 'zod';

export const RegisterSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  confirmPassword: z.string().min(6, 'Password confirmation required'),
  university: z.string().min(2, 'University name is required'),
  department: z.string().optional(),
  semester: z.string().optional(),
  role: z.enum(['STUDENT', 'CLIENT', 'ADMIN']).default('STUDENT'),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
});

export const LoginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const ProfileUpdateSchema = z.object({
  name: z.string().min(2).optional(),
  headline: z.string().max(120).optional(),
  bio: z.string().max(1000).optional(),
  location: z.string().optional(),
  contactPreference: z.enum(['EMAIL', 'PHONE', 'IN_APP']).optional(),
  availability: z.enum(['AVAILABLE', 'BUSY', 'UNAVAILABLE']).optional(),
  experienceLevel: z.enum(['BEGINNER', 'INTERMEDIATE', 'EXPERT']).optional(),
  preferredWorkType: z.enum(['REMOTE', 'HYBRID', 'ON_CAMPUS']).optional(),
  hourlyRate: z.number().min(0).optional(),
  githubUrl: z.string().url().optional().or(z.literal('')),
  linkedinUrl: z.string().url().optional().or(z.literal('')),
  portfolioWebsite: z.string().url().optional().or(z.literal('')),
});

export const AddSkillSchema = z.object({
  skillName: z.string().min(1, 'Skill name is required'),
  category: z.string().default('Web Development'),
  proficiency: z.enum(['BEGINNER', 'INTERMEDIATE', 'EXPERT']).default('INTERMEDIATE'),
});

export const PortfolioItemSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters'),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  imageUrl: z.string().optional(),
  technologies: z.string().min(2, 'Technologies used are required'),
  projectUrl: z.string().url().optional().or(z.literal('')),
  githubUrl: z.string().url().optional().or(z.literal('')),
});

export const GigCreateSchema = z.object({
  title: z.string().min(5, 'Title must be at least 5 characters'),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  category: z.string().min(2, 'Category is required'),
  budgetType: z.enum(['FIXED', 'HOURLY']).default('FIXED'),
  minBudget: z.number().positive('Minimum budget must be positive'),
  maxBudget: z.number().positive('Maximum budget must be positive'),
  deadline: z.string().or(z.date()),
  estimatedDuration: z.string().optional(),
  experienceRequirement: z.enum(['BEGINNER', 'INTERMEDIATE', 'EXPERT']).default('INTERMEDIATE'),
  freelancersNeeded: z.number().int().min(1).default(1),
  additionalInstructions: z.string().optional(),
  attachmentUrl: z.string().optional(),
  skillNames: z.array(z.string()).min(1, 'At least one required skill is needed'),
}).refine((data) => data.maxBudget >= data.minBudget, {
  message: 'Maximum budget must be greater than or equal to minimum budget',
  path: ['maxBudget'],
});

export const ProposalCreateSchema = z.object({
  gigId: z.string().uuid().or(z.string().min(1)),
  coverMessage: z.string().min(20, 'Cover message must be at least 20 characters'),
  proposedPrice: z.number().positive('Proposed price must be positive'),
  estimatedDays: z.number().int().positive('Estimated days must be positive'),
  relevantExperience: z.string().optional(),
  portfolioReference: z.string().optional(),
  attachmentUrl: z.string().optional(),
});

export const MilestoneCreateSchema = z.object({
  projectId: z.string().min(1),
  title: z.string().min(3, 'Milestone title is required'),
  description: z.string().min(5, 'Milestone description is required'),
  dueDate: z.string().or(z.date()),
  amount: z.number().positive('Milestone amount must be positive'),
  orderIndex: z.number().int().optional(),
});

export const DeliverySubmitSchema = z.object({
  projectId: z.string().min(1),
  milestoneId: z.string().optional(),
  description: z.string().min(10, 'Delivery description is required'),
  fileUrl: z.string().min(1, 'Delivery file or URL is required'),
  fileName: z.string().optional(),
  fileSize: z.number().optional(),
});

export const ReviewCreateSchema = z.object({
  projectId: z.string().min(1).optional(),
  targetUserId: z.string().min(1).optional(),
  rating: z.number().int().min(1).max(5, 'Rating must be between 1 and 5 stars'),
  comment: z.string().min(5, 'Review comment must be at least 5 characters'),
}).refine((data) => Boolean(data.projectId || data.targetUserId), {
  message: 'Select a project or freelancer to review',
  path: ['targetUserId'],
});

export const ReportCreateSchema = z.object({
  targetUserId: z.string().optional(),
  gigId: z.string().optional(),
  reason: z.string().min(3, 'Reason is required'),
  details: z.string().optional(),
});

export const EligibilityAssessmentSchema = z.object({
  registrationNumber: z.string().min(4, 'Valid LPU Registration Number is required'),
  program: z.string().min(2, 'Program is required'),
  semester: z.string().min(1, 'Semester is required'),
  cgpa: z.number().min(0, 'CGPA must be at least 0').max(10, 'CGPA cannot exceed 10'),
  tenthPercent: z.number().min(0).max(100, 'Percentage must be between 0 and 100'),
  twelfthPercent: z.number().min(0).max(100, 'Percentage must be between 0 and 100'),
  attendancePercent: z.number().min(0).max(100, 'Attendance must be between 0 and 100'),
  activeBacklogs: z.number().int().min(0).max(20),
  hasDutyLeaveRelaxation: z.boolean().default(false),
  hasDisciplinaryHold: z.boolean().default(false),
  answers: z.record(z.string(), z.number().int().min(0).max(5)),
});

export const GatewayOrderSchema = z.object({
  projectId: z.string().min(1).optional(),
  payeeId: z.string().min(1).optional(),
  amount: z.number().positive('Amount must be positive').max(500000, 'Amount exceeds single transaction cap'),
  paymentPurpose: z.enum(['ESCROW_FUND', 'DIRECT_PAYMENT']).default('ESCROW_FUND'),
  description: z.string().max(240).optional(),
}).refine((data) => Boolean(data.projectId || data.payeeId), {
  message: 'Select a project or freelancer to pay',
  path: ['projectId'],
});

export const GatewayVerifySchema = z.object({
  orderId: z.string().min(1, 'Order ID is required'),
  paymentId: z.string().min(1, 'Razorpay Payment ID is required'),
  signature: z.string().min(1, 'Verification signature is required'),
});
