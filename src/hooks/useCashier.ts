import { useState, useMemo, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useAppStore, Shift, Transaction, TransactionType, TransactionCategory } from '../store/useAppStore';

// Utility to handle JS floating point drift (e.g., 0.1 + 0.2 = 0.30000000000004)
const safeDecimal = (num: number): number => {
  return Number(Math.round(parseFloat(num + 'e' + 2)) + 'e-' + 2);
};

// ============================================================================
// HOOK IMPLEMENTATION
// ============================================================================
export function useCashier() {
  const { user } = useAuth();
  const currentShift = useAppStore(state => state.currentShift);
  const transactions = useAppStore(state => state.transactions);
  const gOpenShift = useAppStore(state => state.openShift);
  const gCloseShift = useAppStore(state => state.closeShift);
  const gAddTransaction = useAppStore(state => state.addTransaction);
  const gAddAttendance = useAppStore(state => state.addAttendance);
  const updateStaff = useAppStore(state => state.updateStaff);
  const updateMember = useAppStore(state => state.updateMember);
  const staff = useAppStore(state => state.staff);
  const members = useAppStore(state => state.members);

  const [isLoading, setIsLoading] = useState(false);

  const shiftTransactions = useMemo(() => {
    if (!currentShift) return [];
    return transactions.filter(t => t.shiftId === currentShift.id);
  }, [transactions, currentShift]);

  // --------------------------------------------------------------------------
  // DERIVED COMPUTED VALUES
  // --------------------------------------------------------------------------
  const totalIncome = useMemo(() => {
    const sum = shiftTransactions
      .filter(t => t.type === 'INCOME')
      .reduce((acc, curr) => acc + curr.amount, 0);
    return safeDecimal(sum);
  }, [shiftTransactions]);

  const totalExpenses = useMemo(() => {
    const sum = shiftTransactions
      .filter(t => t.type === 'EXPENSE')
      .reduce((acc, curr) => acc + curr.amount, 0);
    return safeDecimal(sum);
  }, [shiftTransactions]);

  const expectedCash = useMemo(() => {
    if (!currentShift) return 0;
    const start = Number(currentShift.startingBalance) || 0;
    const income = Number(totalIncome) || 0;
    const expenses = Number(totalExpenses) || 0;
    const result = start + income - expenses;
    return safeDecimal(result);
  }, [currentShift?.startingBalance, totalIncome, totalExpenses]);

  // --------------------------------------------------------------------------
  // MOCK BACKEND FUNCTIONS (Prisma Simulation)
  // --------------------------------------------------------------------------

  /**
   * CREATE: Generates a new OPEN shift in the database.
   */
  const openShift = useCallback(async (startingBalance: number) => {
    if (!user) throw new Error("User must be logged in to open a shift.");
    if (currentShift) throw new Error("A shift is already open. Close it first.");

    setIsLoading(true);
    await new Promise(res => setTimeout(res, 500));

    const newShift: Shift = {
      id: `SHIFT-${Date.now()}`,
      userId: user.id,
      staffName: user.name,
      startTime: new Date(),
      startingBalance: safeDecimal(startingBalance),
      expectedCash: safeDecimal(startingBalance),
      netCash: 0,
      status: 'OPEN',
    };

    gOpenShift(newShift);
    setIsLoading(false);

    return newShift;
  }, [user, currentShift, gOpenShift]);

  /**
   * CREATE: Adds a transaction tied to the current shift.
   */
  const addTransaction = useCallback(async (
    type: TransactionType, 
    amount: number, 
    description: string, 
    category: TransactionCategory,
    staffId?: string,
    memberId?: string,
    subscriptionDetails?: { days: number; sessions: number }
  ) => {
    if (!currentShift) throw new Error("No open shift found. Cannot add transaction.");
    if (amount <= 0) throw new Error("Amount must be greater than 0.");

    setIsLoading(true);
    await new Promise(res => setTimeout(res, 300));

    const newTransaction: Transaction = {
      id: `TX-${Date.now()}`,
      shiftId: currentShift.id,
      type,
      amount: safeDecimal(amount),
      description,
      category,
      createdAt: new Date(),
      staffId,
      memberId,
      subscriptionDetails
    };

    gAddTransaction(newTransaction);

    if (category === 'SUBSCRIPTION' && memberId && subscriptionDetails) {
      const member = members.find(m => m.id === memberId);
      if (member) {
        const currentDate = new Date();
        // Ensure time is stripped for currentDate to make pure date comparisons
        currentDate.setHours(0, 0, 0, 0); 
        
        const currentExpiry = new Date(member.expiry);
        currentExpiry.setHours(0, 0, 0, 0);
        
        // If current expiry is in the future, extend from it. Otherwise, extend from today.
        const baseDate = currentExpiry > currentDate ? currentExpiry : currentDate;
        
        const newExpiryDate = new Date(baseDate);
        newExpiryDate.setDate(newExpiryDate.getDate() + subscriptionDetails.days);

        const remainingSessions = Math.max(0, member.totalSessions - (member.usedSessions || 0));
        const newTotalSessions = remainingSessions + subscriptionDetails.sessions;

        updateMember(memberId, {
          expiry: newExpiryDate.toISOString().split('T')[0],
          totalSessions: newTotalSessions,
          usedSessions: 0,
          plan: `${subscriptionDetails.days} يوم / ${subscriptionDetails.sessions} تمرينة`,
          status: 'نشط'
        });
      }
    }

    setIsLoading(false);

    return newTransaction;
  }, [currentShift, gAddTransaction]);

  /**
   * UPDATE: Closes the current shift and finalizes the netCash in the DB.
   */
  const closeShift = useCallback(async (actualCashFound: number) => {
    if (!currentShift) throw new Error("No open shift to close.");

    setIsLoading(true);
    await new Promise(res => setTimeout(res, 600));

    const actual = safeDecimal(actualCashFound);
    const discrepancy = safeDecimal(actual - expectedCash);

    const closedShift: Shift = {
      ...currentShift,
      endTime: new Date(),
      status: 'CLOSED',
      expectedCash: expectedCash,
      actualCash: actual,
      discrepancy: discrepancy,
      totalIncome: totalIncome,
      totalExpenses: totalExpenses,
      netCash: actual, // Final snapshot of what's in the box
    };

    const finalReport = {
      shift: closedShift,
      transactions: [...shiftTransactions],
      totals: {
        income: totalIncome,
        expenses: totalExpenses,
        expectedCash: expectedCash,
        actualCash: actual,
        discrepancy: discrepancy
      }
    };

    // Auto-Clock Out the staff who is closing the shift
    const operator = staff.find(s => s.id === currentShift.userId);
    if (operator && operator.isClockedIn) {
      updateStaff(operator.id, { isClockedIn: false });
      
      const now = new Date();
      gAddAttendance({
        id: `ATT-${Date.now()}`,
        timestamp: Date.now(),
        time: now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
        date: now.toLocaleDateString('ar-EG', { year: 'numeric', month: '2-digit', day: '2-digit' }),
        memberName: operator.username + ` (موظف استقبال)`,
        phone: 'موظف',
        barcode: operator.id,
        type: 'OUT',
        shiftId: currentShift.id
      });
    }

    gCloseShift(closedShift);
    setIsLoading(false);

    return finalReport;
  }, [currentShift, expectedCash, transactions, totalIncome, totalExpenses, gCloseShift]);

  // --------------------------------------------------------------------------
  // RETURN INTERFACE
  // --------------------------------------------------------------------------
  return {
    currentShift,
    transactions: shiftTransactions,
    totalIncome,
    totalExpenses,
    expectedCash,
    isLoading,    
    openShift,
    addTransaction,
    closeShift,
  };
}
