import {afterEach,describe,expect,it,vi} from 'vitest';
import {api,ApiError} from '../api';
afterEach(()=>vi.unstubAllGlobals());
describe('cliente API',()=>{
 it('valida respuestas correctas y rechaza respuestas incompatibles',async()=>{
  vi.stubGlobal('fetch',vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({usuarios:[{id:'1',alias:'Demo',activo:true,id_usuario_grafo:null}]}),{status:200})).mockResolvedValueOnce(new Response(JSON.stringify({usuarios:'incorrecto'}),{status:200})));
  expect((await api.users()).usuarios[0].alias).toBe('Demo'); await expect(api.users()).rejects.toThrow(/interpretar la información/);
 });
 it('conserva el identificador y estado en errores 503',async()=>{
  vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response(JSON.stringify({error:{codigo:'OPERACION_INCOMPLETA',mensaje:'Pendiente'},operacion_id:'op',sesion_id:'sesion',estado:'pendiente'}),{status:503})));
  try{await api.users();throw Error('No rechazó');}catch(e){expect(e).toBeInstanceOf(ApiError);expect((e as ApiError).operationId).toBe('op');expect((e as ApiError).operationState).toBe('pendiente');}
 });
 it('informa problemas de red sin inventar datos',async()=>{
  vi.stubGlobal('fetch',vi.fn().mockRejectedValue(new TypeError('network')));await expect(api.users()).rejects.toThrow(/No se pudo conectar/);
 });
});
