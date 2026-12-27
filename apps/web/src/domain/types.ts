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
/** Reserva que a biblioteca cancelou porque o exemplar foi retirado de circulação. */
export type CanceledHold = { id: string; bookId: string; canceledAt: string };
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
/** O que aconteceu com a reserva do exemplar que mudou de estado, se havia uma. */
export type ConditionResult = Copy & { reservation: 'MOVED' | 'CANCELED' | null };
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
export type StudentRow = {
  id: string;
  name: string;
  registration: string;
  detail: string;
  active: boolean;
  hasAccount: boolean;
};
export type ImportResult = {
  applied: boolean;
  created: number;
  updated: number;
  unchanged: number;
  errors: { line: number; message: string }[];
};
export type StaffMember = {
  id: string;
  name: string;
  email: string;
  role: Exclude<Role, 'STUDENT'>;
  active: boolean;
  invitePending: boolean;
};
export type Invite = { inviteLink: string; emailed: boolean };
export type Policy = { maxActive: number; loanDays: number; holdHours: number };
