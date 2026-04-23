import { useState, useEffect } from 'react';
import { useAppStore } from '../store/useAppStore';

export interface ExpiringMember {
  id: string;
  name: string;
  daysRemaining: number;
}

export interface DashboardStats {
  activeMembers: number;
  activeMembersChange: number; // percentage
  dailyRevenue: number;
  monthlyRevenue: number;
  liveTrainees: number;
  upcomingRenewalsCount: number;
  expiringMembers: ExpiringMember[];
}

export function useDashboard() {
  const [isLoading, setIsLoading] = useState(true);
  const members = useAppStore(state => state.members);
  const staff = useAppStore(state => state.staff);
  const transactions = useAppStore(state => state.transactions);
  const attendanceLog = useAppStore(state => state.attendanceLog);
  
  const [liveTrainees, setLiveTrainees] = useState(0);

  useEffect(() => {
    // Initial load simulation
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 800);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const calculateTrainees = () => {
      const now = Date.now();
      const stayDurationMs = 1.5 * 60 * 60 * 1000; // 90 minutes
      
      // 1. Get all unique active client barcodes (not coaches, not staff)
      const clientIds = new Set(members.filter(m => !m.isCoach).map(m => m.id));
      
      // 2. Group attendance by member
      const memberLastAction: Record<string, { type: 'IN' | 'OUT' | undefined, timestamp: number }> = {};
      
      // Sort oldest to newest to find the last action
      const sortedLog = [...attendanceLog].sort((a, b) => a.timestamp - b.timestamp);
      
      sortedLog.forEach(log => {
        if (clientIds.has(log.barcode)) {
          memberLastAction[log.barcode] = {
            type: log.type as any,
            timestamp: log.timestamp
          };
        }
      });

      // 3. Count those whose last action was IN (or simple entry) AND within last 90 mins
      let count = 0;
      Object.values(memberLastAction).forEach(action => {
        const isStillInTimeRange = (now - action.timestamp) < stayDurationMs;
        const isNotClockedOut = action.type !== 'OUT';
        
        if (isStillInTimeRange && isNotClockedOut) {
          count++;
        }
      });

      setLiveTrainees(count);
    };

    calculateTrainees();
    const interval = setInterval(calculateTrainees, 30000); // Re-calculate every 30 seconds
    return () => clearInterval(interval);
  }, [attendanceLog, members]);

  // Derived real data
  const activeMembers = members.filter(m => m.status === 'نشط').length;
  
  // Real revenue calculated from state (Today only)
  const dailyRevenue = transactions
    .filter(t => {
      const isIncome = t.type === 'INCOME';
      const isToday = new Date(t.createdAt).toDateString() === new Date().toDateString();
      return isIncome && isToday;
    })
    .reduce((sum, t) => sum + t.amount, 0);

  // Month Revenue
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();
  const monthlyRevenue = transactions
    .filter(t => {
      const date = new Date(t.createdAt);
      return t.type === 'INCOME' && date.getMonth() === currentMonth && date.getFullYear() === currentYear;
    })
    .reduce((sum, t) => sum + t.amount, 0);

  // Expiring members (Exclude coaches)
  const expiringMembersList = members
    .filter(m => !m.isCoach) // Don't show coaches in expiring memberships
    .map(member => {
      const expiry = new Date(member.expiry).getTime();
      const nowTime = new Date().getTime();
      const daysRemaining = Math.max(0, Math.floor((expiry - nowTime) / (1000 * 60 * 60 * 24)));
      return { id: member.id, name: member.name, daysRemaining };
    })
    .filter(m => m.daysRemaining <= 30) // only show if expiring within 30 days
    .sort((a, b) => a.daysRemaining - b.daysRemaining);

  // Count renewals within 7 days
  const upcomingRenewalsCount = expiringMembersList.filter(m => m.daysRemaining <= 7).length;

  const stats: DashboardStats = {
    activeMembers,
    activeMembersChange: 5.2, // Still mock the history change percentage since we don't store 30 days of history
    dailyRevenue,
    monthlyRevenue,
    liveTrainees: liveTrainees,
    upcomingRenewalsCount,
    expiringMembers: expiringMembersList.slice(0, 5)
  };

  return { stats, isLoading };
}
