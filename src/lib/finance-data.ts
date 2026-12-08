import { supabase } from '@/integrations/supabase/client';
import { accountSchema, transactionSchema, type Account, type Transaction, type Notification } from './finance';
export const financeKey = ['finance'] as const;
export async function loadFinance() {
  const accounts:Account[]=[]; const transactions:Transaction[]=[];
  for(let offset=0;;offset+=1000) { const {data,error}=await supabase.from('accounts').select('*').order('created_at',{ascending:true}).order('id').range(offset,offset+999); if(error) throw error; accounts.push(...data); if(data.length<1000) break; }
  for(let offset=0;;offset+=1000) { const {data,error}=await supabase.from('transactions').select('*').order('occurred_on',{ascending:false}).order('id').range(offset,offset+999); if(error) throw error; transactions.push(...data); if(data.length<1000) break; }
  const {data:notifications,error}=await supabase.from('notifications').select('*').order('created_at',{ascending:false}).limit(100); if(error) throw error;
  return {accounts,transactions,notifications:notifications as Notification[]};
}
export async function saveAccount(values:unknown,id?:string) { const value=accountSchema.parse(values); const query=id?supabase.from('accounts').update(value).eq('id',id):supabase.from('accounts').insert({...value,currency:'USD'}); const {data,error}=await query.select('id').single(); if(error) throw error; return data; }
export async function removeAccount(id:string) { const {error}=await supabase.from('accounts').delete().eq('id',id); if(error) throw error; }
export async function saveTransaction(values:unknown,id?:string) { const value=transactionSchema.parse(values); const query=id?supabase.from('transactions').update(value).eq('id',id):supabase.from('transactions').insert(value); const {data,error}=await query.select('id').single(); if(error) throw error; return data; }
export async function removeTransaction(id:string) { const {error}=await supabase.from('transactions').delete().eq('id',id); if(error) throw error; }
export async function markNotificationsRead(ids:string[]) { if(!ids.length) return; const {error}=await supabase.from('notifications').update({read_at:new Date().toISOString()}).in('id',ids); if(error) throw error; }
