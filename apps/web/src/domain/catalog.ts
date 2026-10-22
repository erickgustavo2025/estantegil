import type { Book } from './types';

export const books: Book[] = [
  {
    id: 'dom-casmurro',
    title: 'Dom Casmurro',
    author: 'Machado de Assis',
    category: 'Literatura brasileira',
    description:
      'Uma memória, um amor e uma dúvida que atravessa gerações. Bentinho revisita a juventude e sua relação com Capitu neste clássico da literatura brasileira.',
    year: 1899,
    pages: 256,
    cover: '/covers/dom-casmurro.svg',
    recommendation:
      'Para conversar depois da última página. A história é conhecida; as suas perguntas, não.',
  },
  {
    id: 'pequeno-principe',
    title: 'O Pequeno Príncipe',
    author: 'Antoine de Saint-Exupéry',
    category: 'Ficção',
    description:
      'Um encontro no deserto abre caminho para uma viagem sobre amizade, cuidado e as coisas que os adultos às vezes esquecem de enxergar.',
    year: 1943,
    pages: 96,
    cover: '/covers/pequeno-principe.svg',
  },
  {
    id: 'cortico',
    title: 'O Cortiço',
    author: 'Aluísio Azevedo',
    category: 'Literatura brasileira',
    description:
      'As vidas de uma comunidade se cruzam em um cortiço carioca. Uma leitura sobre convivência, ambição e as forças sociais do Brasil do século XIX.',
    year: 1890,
    pages: 304,
    cover: '/covers/cortico.svg',
  },
  {
    id: 'mensagem',
    title: 'Mensagem',
    author: 'Fernando Pessoa',
    category: 'Poesia',
    description:
      'Poemas que atravessam símbolos, viagens e o imaginário português. Um livro curto para ler devagar e reencontrar em diferentes momentos.',
    year: 1934,
    pages: 112,
    cover: '/covers/mensagem.svg',
  },
  {
    id: 'alice',
    title: 'Alice no País das Maravilhas',
    author: 'Lewis Carroll',
    category: 'Ficção',
    description:
      'Uma queda inesperada leva Alice a um lugar onde a lógica muda de forma. Imaginação e curiosidade acompanham cada encontro desta aventura.',
    year: 1865,
    pages: 176,
    cover: '/covers/alice.svg',
  },
  {
    id: 'logica',
    title: 'Primeiros passos em programação',
    author: 'Acervo didático demonstrativo',
    category: 'Tecnologia',
    description:
      'Material fictício da demonstração: uma introdução a algoritmos, variáveis e estruturas de decisão. Representa os materiais técnicos que poderão integrar o acervo.',
    year: 2026,
    pages: 180,
    cover: '/covers/logica.svg',
  },
];
