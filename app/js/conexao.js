/* Conexão com a nuvem (Supabase, projeto banco-principal).
   A chave publicável é pública por natureza (não dá acesso a Frota/DAG — testado em 06/12/2026);
   a proteção dos dados da loja é a chave de acesso da loja + RLS no banco.
   Vazio = app roda só em modo local. */
window.SP_CONFIG = {
  supabaseUrl: 'https://chnebivdbwabitgvmkat.supabase.co',
  supabaseKey: 'sb_publishable_u5aedyAAum54EeiDdk4vBQ_E6JQmzRL',
  lojaChave: decodeURIComponent('sp-gdu_KYk3wxVsU38kSJakql-4') // acesso direto, sem pedir chave (decisão do Douglas 06/12/2026: dados ficam acessíveis a quem tiver o endereço)
};
