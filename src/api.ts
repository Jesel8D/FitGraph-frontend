import {z} from 'zod';
const record=z.record(z.unknown());
const user=z.object({id:z.string(),alias:z.string(),activo:z.boolean(),id_usuario_grafo:z.string().nullable()}).passthrough();
const exercise=z.object({id_ejercicio:z.string(),nombre:z.string(),estado:z.string().optional(),nivel_minimo:z.string().optional(),modalidad_equipo:z.string().optional()}).passthrough();
const routine=z.object({id_rutina:z.string(),nombre:z.string(),estado:z.string().optional()}).passthrough();
const planned=z.object({id_sesion:z.string(),nombre:z.string().optional(),orden:z.number().optional()}).passthrough();
const routineEntry=z.object({rutina:routine,propietario_id:z.string().nullable()});
const session=z.object({id:z.string(),usuario_id:z.string(),estado:z.string(),realizada_en:z.string(),id_sesion_planificada_grafo:z.string().nullable()}).passthrough();
const series=z.object({numero:z.number(),repeticiones:z.number(),carga_kg:z.number(),rir:z.number()});
const detail=z.object({sesion_id:z.string(),version:z.number(),observaciones:z.string().optional(),ejercicios:z.array(z.object({id_ejercicio_grafo:z.string(),series:z.array(series)}))}).passthrough();
const exerciseDetail=z.object({ejercicio:exercise,relaciones:z.array(z.object({tipo:z.string(),destino:record,etiquetas:z.array(z.string())}))});
const planEntry=z.object({sesion:planned,programacion:record.nullable(),ejercicio:exercise.nullable()});
const routineDetail=z.object({rutina:routine,planificacion:z.array(planEntry)});
const sessionDetail=z.object({sesion:session,bitacora:detail.nullable(),planificacion:z.object({sesion:planned,ejercicios:z.array(z.object({programacion:record.nullable(),ejercicio:exercise.nullable()}))}).nullable(),conocimiento:z.array(exerciseDetail),advertencias:z.array(z.string())});
const writeResult=z.object({sesion:session,bitacora:detail,operacion_id:z.string()}).refine(x=>x.sesion.estado==='completada'&&x.bitacora.sesion_id===x.sesion.id,{message:'El registro no está confirmado'});
const operation=z.object({id:z.string(),sesion_id:z.string(),estado:z.string(),intentos:z.number(),error_codigo:z.string().nullable()}).passthrough();
const health=z.object({motores:z.object({postgresql:z.string(),mongodb:z.string(),neo4j:z.string()})});
export type User=z.infer<typeof user>; export type Exercise=z.infer<typeof exercise>; export type Routine=z.infer<typeof routineEntry>; export type Session=z.infer<typeof session>; export type TrainingDetail=z.infer<typeof sessionDetail>; export type RoutineDetail=z.infer<typeof routineDetail>; export type ExerciseDetail=z.infer<typeof exerciseDetail>;
export type TrainingInput={usuario_id:string;sesion_planificada_grafo_id:string|null;realizada_en:string;bitacora:{observaciones?:string;ejercicios:{id_ejercicio_grafo:string;series:{numero:number;repeticiones:number;carga_kg:number;rir:number}[]}[]}};
export class ApiError extends Error { constructor(public status:number, message:string, public code?:string, public operationId?:string, public sessionId?:string, public operationState?:string) {super(message);} }
async function request<T>(path:string,schema:z.ZodType<T>,options:RequestInit={},acceptedStatuses:number[]=[]):Promise<T> {
 let res:Response; try {res=await fetch('/api'+path,{...options,headers:{...(options.body?{'Content-Type':'application/json'}:{}),...options.headers}});} catch {throw new ApiError(0,'No se pudo conectar. Revisa tu conexión e intenta nuevamente.');}
 let data:unknown; try {data=await res.json();} catch {throw new ApiError(res.status,'No pudimos leer la información. Intenta nuevamente.');}
 if(!res.ok && !acceptedStatuses.includes(res.status)){const err=z.object({error:z.object({codigo:z.string(),mensaje:z.string()}),operacion_id:z.string().optional(),sesion_id:z.string().optional(),estado:z.string().optional()}).safeParse(data); const message=res.status===400?'Revisa los datos e intenta nuevamente.':res.status===404?'No encontramos la información solicitada.':res.status===409?'No se pudo completar por un conflicto. Revisa el registro e intenta nuevamente.':'No pudimos completar la solicitud. Intenta nuevamente.';throw new ApiError(res.status,message,err.success?err.data.error.codigo:undefined,err.success?err.data.operacion_id:undefined,err.success?err.data.sesion_id:undefined,err.success?err.data.estado:undefined);}
 const parsed=schema.safeParse(data); if(!parsed.success)throw new ApiError(res.status,'No pudimos interpretar la información. Intenta nuevamente.'); return parsed.data;
}
export const api={
 users:()=>request('/usuarios',z.object({usuarios:z.array(user)})), routines:()=>request('/rutinas',z.object({rutinas:z.array(routineEntry)})), exercises:()=>request('/ejercicios',z.object({ejercicios:z.array(z.object({ejercicio:exercise}))})), sessions:()=>request('/sesiones-realizadas',z.object({sesiones:z.array(session)})),
 routine:(id:string)=>request('/rutinas/'+encodeURIComponent(id),routineDetail), exercise:(id:string)=>request('/ejercicios/'+encodeURIComponent(id),exerciseDetail), session:(id:string)=>request('/sesiones-realizadas/'+encodeURIComponent(id),sessionDetail), operation:(id:string)=>request('/operaciones/'+encodeURIComponent(id),operation),
 create:(body:TrainingInput,key:string)=>request('/sesiones-realizadas',writeResult,{method:'POST',headers:{'Idempotency-Key':key},body:JSON.stringify(body)}),
 health:()=>request('/health',health,{},[503])
};
