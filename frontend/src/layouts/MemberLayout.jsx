import {
  LayoutDashboard,
  FilePlus2,
  ClipboardList,
  HandCoins,
  Zap,
  LineChart,
  Sparkles,
  MessageSquareHeart,
  Bell,
  UserCircle,
} from 'lucide-react';
import DashboardLayout from './DashboardLayout';
import { useAuth } from '../hooks/useAuth';
import { useAppData } from '../hooks/useAppData';

export default function MemberLayout() {
  const { user } = useAuth();
  const { notifications } = useAppData();

  const unreadCount = notifications.filter(
    (n) => n.userId === Number(user?.userId) && !n.isRead
  ).length;

  const navItems = [
    { label: 'Dashboard', path: '/member/dashboard', icon: LayoutDashboard, exact: true },
    { label: 'Submit Consumption', path: '/member/submit-consumption', icon: FilePlus2 },
    { label: 'My Readings', path: '/member/readings', icon: ClipboardList },
    { label: 'Energy Requests', path: '/member/requests', icon: HandCoins },
    { label: 'Available Offers', path: '/member/offers', icon: Zap },
    { label: 'Consumption Analytics', path: '/member/analytics', icon: LineChart },
    { label: 'AI & ML Insights', path: '/member/ai-insights', icon: Sparkles },
    { label: 'Community Board', path: '/member/community-board', icon: MessageSquareHeart },
    { label: 'Notifications', path: '/member/notifications', icon: Bell, badge: unreadCount },
    { label: 'My Profile', path: '/member/profile', icon: UserCircle },
  ];

  return (
    <DashboardLayout
      navItems={navItems}
      profileRoute="/member/profile"
      notificationsRoute="/member/notifications"
    />
  );
}
