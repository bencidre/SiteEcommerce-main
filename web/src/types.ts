export type Categoria = {
  id: number;
  nome: string;
  imagem: string | null;
};

export type Produto = {
  id: number;
  nome: string;
  descricao?: string | null;
  valor: number;
  imagem?: string | null;
  categoria?: Categoria | null;
  categoria_id?: number | null;
};
