import { BookMarked, ArrowRight, BookOpen } from 'lucide-react';
import { useLibraryContext } from '../../state/useLibrary';
export function NoticesPage() {
  const { headingRef, navigate } = useLibraryContext();
  return (
    <>
      <div className="page-heading">
        <p className="eyebrow">DA BIBLIOTECA PARA VOCÊ</p>
        <h1 ref={headingRef} tabIndex={-1}>
          Nosso mural
        </h1>
        <p>Recados, descobertas e bons motivos para passar por aqui.</p>
      </div>
      <div className="notice-list">
        <article className="notice">
          <span className="notice-icon">
            <BookMarked size={25} aria-hidden="true" />
          </span>
          <div>
            <span className="eyebrow">INDICAÇÃO DA MONITORIA</span>
            <h2>Qual livro você indicaria para um amigo?</h2>
            <p>
              Explore as escolhas da monitoria no catálogo. Uma conversa sobre leitura pode começar
              com uma indicação sua.
            </p>
            <button className="text-button" onClick={() => navigate('catalog')}>
              Ver as escolhas
              <ArrowRight size={17} aria-hidden="true" />
            </button>
          </div>
        </article>
        <article className="notice">
          <span className="notice-icon green">
            <BookOpen size={25} aria-hidden="true" />
          </span>
          <div>
            <span className="eyebrow">CUIDADO COM O ACERVO</span>
            <h2>A próxima leitura também depende de você.</h2>
            <p>
              Use um marcador, cuide das páginas e devolva seu livro à equipe. Percebeu algum dano?
              Avise no atendimento.
            </p>
          </div>
        </article>
      </div>
      <p className="subtle-note">
        Recados ilustrativos da prévia. A publicação pela monitoria fará parte da integração com o
        servidor.
      </p>
    </>
  );
}
