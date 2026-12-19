import {
  LayoutDashboard,
  Sun,
  PlusCircle,
  FilePlus2,
  ClipboardList,
  Zap,
  ArrowDownToLine,
  BarChart3,
  Sparkles,
  MessageSquareHeart,
  Bell,
  UserCircle,
} from 'lucide-react';
import DashboardLayout from './DashboardLayout';
import { useAuth } from '../hooks/useAuth';
import { useAppData } from '../hooks/useAppData';

export default function ProsumerLayout() {
  const { user } = useAuth();
  const { notifications } = useAppData();

  const unreadCount = notifications.filter(
    (n) => n.userId === Number(user?.userId) && !n.isRead
  ).length;

  const navItems = [
    { label: 'Dashboard', path: '/prosumer/dashboard', icon: LayoutDashboard, exact: true },
    { label: 'My Installations', path: '/prosumer/installations', icon: Sun, exact: true },
    { label: 'Add Installation', path: '/prosumer/installations/new', icon: PlusCircle },
    { label: 'Submit Energy Reading', path: '/prosumer/submit-reading', icon: FilePlus2 },
    { label: 'My Readings', path: '/prosumer/readings', icon: ClipboardList },
    { label: 'Energy Offers', path: '/prosumer/offers', icon: Zap },
    { label: 'Energy Requests', path: '/prosumer/requests', icon: ArrowDownToLine },
    { label: 'Energy Analytics', path: '/prosumer/analytics', icon: BarChart3 },
    { label: 'AI & ML Insights', path: '/prosumer/ai-insights', icon: Sparkles },
    { label: 'Community Board', path: '/prosumer/community-board', icon: MessageSquareHeart },
    { label: 'Notifications', path: '/prosumer/notifications', icon: Bell, badge: unreadCount },
    { label: 'My Profile', path: '/prosumer/profile', icon: UserCircle },
  ];

  return (
    <DashboardLayout
      navItems={navItems}
      profileRoute="/prosumer/profile"
      notificationsRoute="/prosumer/notifications"
    />
  );
}
