import {useCallback,useEffect,useState} from 'react';
export function useResource<T>(fetcher:()=>Promise<T>,deps:unknown[]=[],enabled=true) {
 const [data,setData]=useState<T|null>(null),[error,setError]=useState(''),[loading,setLoading]=useState(true),[version,setVersion]=useState(0);
 useEffect(()=>{let active=true;if(!enabled){setData(null);setLoading(false);return()=>{active=false};}setLoading(true);setError('');fetcher().then(x=>{if(active)setData(x)}).catch(e=>{if(active)setError(e instanceof Error?e.message:'No se pudieron cargar los datos')}).finally(()=>{if(active)setLoading(false)});return()=>{active=false};},[version,enabled,...deps]);
 return {data,error,loading,refresh:useCallback(()=>setVersion(x=>x+1),[])};
}
