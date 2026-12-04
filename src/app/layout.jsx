import './globals.css';
import { ClerkProvider } from '@clerk/nextjs';
import { AuthProvider } from '@/context/AuthContext';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import RouteTransition from '@/components/layout/RouteTransition';

export const metadata = {
  title: 'CampusCraft – Skills Meet Opportunity. Talent Builds Together.',
  description:
    'CampusCraft is the premier student freelancing marketplace connecting verified campus talent with real clients, structured work agreements, and skill-based matching.',
};

export default function RootLayout({
  children,
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className="min-h-screen flex flex-col bg-background text-foreground antialiased selection:bg-primary-100 selection:text-primary"
      >
        <ClerkProvider signInUrl="/sign-in" signUpUrl="/sign-up">
          <AuthProvider>
            <Navbar />
            <RouteTransition>{children}</RouteTransition>
            <Footer />
          </AuthProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}
