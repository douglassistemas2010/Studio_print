/* Conexão com a nuvem (Supabase). A chave publicável é pública por natureza;
   a proteção dos dados é a chave de acesso da loja + RLS no banco.
   Vazio = app roda só em modo local. */
window.SP_CONFIG = {
  supabaseUrl: '',
  supabaseKey: ''
};
