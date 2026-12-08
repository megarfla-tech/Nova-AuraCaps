-- AuraCaps: políticas opcionais para o cliente cancelar e apagar os próprios pedidos.
-- Execute no SQL Editor do Supabase somente se as políticas atuais bloquearem essas ações.
-- Não altera tabelas, colunas, dados ou relacionamentos.

-- Permite ao cliente atualizar somente o status para cancelled em pedidos próprios
-- que ainda não saíram para entrega. A política SELECT existente deve continuar ativa.
create policy "customers_cancel_own_unshipped_orders"
on public.orders
for update
to authenticated
using (
  exists (
    select 1
    from public.customers c
    where c.id = orders.customer_id
      and c.auth_user_id = auth.uid()
  )
  and lower(coalesce(status, '')) not in (
    'out_for_delivery', 'shipped', 'envio', 'enviado',
    'saiu_para_entrega', 'em_transito', 'delivered', 'completed', 'entregue'
  )
)
with check (
  exists (
    select 1
    from public.customers c
    where c.id = orders.customer_id
      and c.auth_user_id = auth.uid()
  )
  and lower(coalesce(status, '')) = 'cancelled'
);

-- Permite apagar somente pedidos próprios já concluídos/entregues.
create policy "customers_delete_own_completed_orders"
on public.orders
for delete
to authenticated
using (
  exists (
    select 1
    from public.customers c
    where c.id = orders.customer_id
      and c.auth_user_id = auth.uid()
  )
  and lower(coalesce(status, '')) in ('delivered', 'completed', 'entregue', 'retirado')
);
