import {
  LayoutDashboard,
  Building2,
  Users,
  Sun,
  ClockAlert,
  History,
  Zap,
  HandCoins,
  GitMerge,
  BarChart3,
  Sparkles,
  ShieldCheck,
  Leaf,
  FileSpreadsheet,
  UserCircle,
} from 'lucide-react';
import DashboardLayout from './DashboardLayout';
import { useAppData } from '../hooks/useAppData';

export default function CoordinatorLayout() {
  const { readings, posts, requests } = useAppData();

  const pendingReadingsCount = readings.filter((r) => r.status === 'PENDING').length;
  const pendingPostsCount = posts.filter((p) => p.postStatus === 'PENDING').length;
  const pendingRequestsCount = requests.filter((r) => r.status === 'PENDING').length;

  const navItems = [
    { label: 'Dashboard', path: '/coordinator/dashboard', icon: LayoutDashboard, exact: true },
    { label: 'Communities', path: '/coordinator/communities', icon: Building2 },
    { label: 'User Management', path: '/coordinator/users', icon: Users },
    { label: 'Installation Management', path: '/coordinator/installations', icon: Sun },
    { label: 'Pending Readings', path: '/coordinator/pending-readings', icon: ClockAlert, badge: pendingReadingsCount },
    { label: 'Reading Review History', path: '/coordinator/review-history', icon: History },
    { label: 'Energy Offers', path: '/coordinator/offers', icon: Zap },
    { label: 'Energy Requests', path: '/coordinator/requests', icon: HandCoins, badge: pendingRequestsCount },
    { label: 'Energy Allocations', path: '/coordinator/allocations', icon: GitMerge },
    { label: 'Community Analytics', path: '/coordinator/analytics', icon: BarChart3 },
    { label: 'AI & ML Insights', path: '/coordinator/ai-insights', icon: Sparkles },
    { label: 'Post Moderation', path: '/coordinator/moderation', icon: ShieldCheck, badge: pendingPostsCount },
    { label: 'Environmental Analytics', path: '/coordinator/environmental', icon: Leaf },
    { label: 'Reports', path: '/coordinator/reports', icon: FileSpreadsheet },
    { label: 'My Profile', path: '/coordinator/profile', icon: UserCircle },
  ];

  return (
    <DashboardLayout
      navItems={navItems}
      profileRoute="/coordinator/profile"
      notificationsRoute="/coordinator/notifications"
    />
  );
}
