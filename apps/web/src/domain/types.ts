export type Category = 'Literatura brasileira' | 'Ficção' | 'Poesia' | 'Tecnologia';
export type Book = {
  id: string;
  title: string;
  author: string;
  category: Category;
  description: string;
  year: number;
  pages: number;
  cover: string;
  recommendation?: string;
};
export type Copy = { id: string; bookId: string; condition: 'GOOD' | 'DAMAGED' };
export type Circulation = {
  id: string;
  code: string;
  studentId: string;
  studentName: string;
  copyId: string;
  bookId: string;
  state: 'RESERVED' | 'BORROWED' | 'RETURNED' | 'CANCELED';
  createdAt: string;
  expiresAt: string;
  dueAt?: string;
};
export type LibraryState = { copies: Copy[]; circulation: Circulation[] };
export type Result =
  { ok: true; state: LibraryState; record?: Circulation } | { ok: false; error: string };
