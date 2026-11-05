export type Category = 'Literatura brasileira' | 'Ficção' | 'Poesia' | 'Tecnologia';
export type Book = {
  id: string;
  title: string;
  author: string;
  category: Category;
  description: string;
  year: number;
  pages: number;
  cover: string | null;
  recommendation?: string | null;
  available: boolean;
};
export type Role = 'STUDENT' | 'MONITOR' | 'LIBRARIAN';
export type Person = { id: string; name: string; detail: string; initials: string; role: Role };
/** Registro de reserva ou empréstimo. Aluno não recebe studentName nem copyId. */
export type Circulation = {
  id: string;
  code: string;
  studentName?: string;
  bookId: string;
  copyId?: string;
  state: 'RESERVED' | 'BORROWED' | 'RETURNED' | 'CANCELED' | 'EXPIRED';
  createdAt: string;
  expiresAt: string;
  dueAt?: string | null;
};
export type NoticeKind = 'RECOMMENDATION' | 'CARE' | 'GENERAL';
export type Notice = {
  id: string;
  kind: NoticeKind;
  title: string;
  body: string;
  authorName: string;
  createdAt: string;
};
export type CopyStatus = 'AVAILABLE' | 'RESERVED' | 'BORROWED' | 'DAMAGED';
export type Copy = { id: string; condition: 'GOOD' | 'DAMAGED'; status: CopyStatus };
export type NewBook = {
  title: string;
  author: string;
  category: Category;
  description: string;
  year: number;
  pages: number;
  copies: number;
  recommendation?: string;
};
export type Policy = { maxActive: number; loanDays: number; holdHours: number };
