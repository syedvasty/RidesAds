'use client';
export async function adminRequest<T>(path:string,init?:RequestInit):Promise<T>{const response=await fetch(`/api/reviews/${path}`,init);if(response.status===401)throw new Error('AUTHENTICATION_REQUIRED');const payload=response.status===204?null:await response.json();if(!response.ok)throw new Error(payload?.message??'Request failed');return payload as T;}
export function AdminStatus({text,retry}:{text:string;retry?:()=>void}){return <main className="centered"><div className="status-card" role="status" aria-live="polite"><h1>{text}</h1>{retry&&<button onClick={retry}>Try again</button>}</div></main>}
export const money=(cents:number)=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(cents/100);
