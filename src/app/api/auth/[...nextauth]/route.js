import NextAuthModule from 'next-auth';
import CredentialsProviderModule from 'next-auth/providers/credentials';
import prisma from '@/lib/prisma';

const NextAuth = NextAuthModule.default ?? NextAuthModule;
const CredentialsProvider = CredentialsProviderModule.default ?? CredentialsProviderModule;

const authOptions = {
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'text', placeholder: 'you@example.com' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials) return null;
        const { email, password } = credentials;
        // Simple check: find user by email (case‑insensitive). In real app verify password via Supabase/hashed storage.
        const user = await prisma.user.findUnique({
          where: { email: email?.toLowerCase() },
        });
        if (!user) return null;
        // TODO: replace with proper password verification.
        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        };
      },
    }),
  ],
  callbacks: {
    async session({ session, token }) {
      // Attach user id and role to the session
      if (session.user) {
        session.user.id = token.sub;
        session.user.role = (token).role;
      }
      return session;
    },
    async jwt({ token, user }) {
      if (user) {
        token.role = (user).role;
      }
      return token;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };