import React from 'react';
import DashboardClient from './DashboardClient';

export const metadata = {
  title: 'Overview & Marketplace Analytics | CampusCraft',
  description: 'Track campus freelancing escrow, active gigs, top student talents, and portfolio earnings in real time.',
};

export default function DashboardPage() {
  return <DashboardClient />;
}
