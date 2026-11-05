-- Livros cadastrados pela bibliotecária podem ficar sem capa; a interface desenha uma com o título.
ALTER TABLE books ALTER COLUMN cover DROP NOT NULL;
