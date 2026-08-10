export type Owner = "Casal" | "Pessoa 1" | "Pessoa 2";
export type TxType = "income" | "expense";

export interface Transaction {
  id: string; description: string; amount: number; type: TxType; category: string;
  date: string; owner: Owner; accountId?: string; cardId?: string; status?: "paid"|"pending";
  notes?: string; createdAt?: unknown;
}
export interface Account {
  id: string; name: string; bank: string; balance: number;
  type: "checking"|"savings"|"wallet"; color?: string;
}
export interface Card {
  id: string; name: string; bank: string; limit: number; closingDay: number; dueDay: number;
}
export interface Salary {
  id: string; name: string; owner: Owner; amount: number; payday: number; active: boolean;
}
export interface RecurringBill {
  id: string; description: string; amount: number; category: string; dueDay: number; owner: Owner; active: boolean;
}
export interface Installment {
  id: string; description: string; totalAmount: number; installments: number; currentInstallment: number;
  monthlyAmount: number; firstDueDate: string; cardId?: string; owner: Owner; active: boolean;
}
export interface Goal {
  id: string; name: string; target: number; saved: number; deadline?: string; type: "goal"|"emergency";
}
export interface Budget {
  id: string; month: string; category: string; planned: number;
}
export interface Transfer {
  id: string; fromAccountId: string; toAccountId: string; amount: number; date: string; description?: string;
}
