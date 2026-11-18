import {test,expect} from '@playwright/test';
import {randomUUID} from 'node:crypto';

// Estas pruebas aíslan estados visuales con respuestas simuladas; no son evidencia de integración real.
async function mockBase(page:import('@playwright/test').Page){
 const user={id:'11111111-1111-4111-8111-111111111111',alias:'Ana demo',activo:true,id_usuario_grafo:'U001'};
 const exercise=(id:string,nombre:string,nivel_minimo:string)=>({id_ejercicio:id,nombre,nivel_minimo,estado:'activo',modalidad_equipo:'sin_equipo'});
 const exercises=[exercise('EX-01','Press con mancuernas','intermedio'),exercise('EX-02','Flexiones','principiante'),exercise('EX-06','Press avanzado con mancuerna','avanzado')];
 const routine={id_rutina:'R001',nombre:'Torso en gimnasio',estado:'publicada'};
 const reply=(body:unknown)=>({status:200,contentType:'application/json',body:JSON.stringify(body)});
 await page.route('**/api/health',r=>r.fulfill(reply({motores:{postgresql:'disponible',mongodb:'disponible',neo4j:'disponible'}})));
 await page.route('**/api/usuarios',r=>r.fulfill(reply({usuarios:[user,{id:'33333333-3333-4333-8333-333333333333',alias:'Luis demo',activo:true,id_usuario_grafo:null}]})));
 await page.route('**/api/rutinas',r=>r.fulfill(reply({rutinas:[{rutina:routine,propietario_id:'U001'}]})));
 await page.route('**/api/rutinas/R001',r=>r.fulfill(reply({rutina:routine,planificacion:[{sesion:{id_sesion:'S001',nombre:'Torso A'},programacion:{series:3},ejercicio:exercises[0]}]})));
 await page.route('**/api/ejercicios',r=>r.fulfill(reply({ejercicios:exercises.map(e=>({ejercicio:e}))})));
 await page.route('**/api/sesiones-realizadas',r=>r.fulfill(reply({sesiones:[]})));
}
async function openForm(page:import('@playwright/test').Page){await page.goto('/');await expect(page.getByRole('heading',{name:'Hola, Ana.'})).toBeVisible();await page.getByRole('navigation').getByRole('button',{name:'Registrar',exact:true}).click();await page.getByLabel('Ejercicio 1',{exact:true}).selectOption('EX-01');await page.getByLabel('Repeticiones ejercicio 1 serie 1').fill('9');await page.getByLabel('Carga ejercicio 1 serie 1').fill('10');await page.getByLabel('RIR ejercicio 1 serie 1').fill('2');}

test('estado vacío, filtro y navegación responsive (datos simulados)',async({page})=>{
 await mockBase(page);
 await page.setViewportSize({width:390,height:844});await page.goto('/');await expect(page.getByRole('heading',{name:'Hola, Ana.'})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
 await page.getByRole('navigation').getByRole('button',{name:'Ejercicios'}).click();await page.getByPlaceholder('Buscar ejercicio').fill('no-existe-fitgraph');await expect(page.getByText('Sin resultados')).toBeVisible();
 await page.getByPlaceholder('Buscar ejercicio').fill('');await page.getByLabel('Filtrar por nivel').selectOption('principiante');await expect(page.getByRole('button',{name:/Flexiones/})).toBeVisible();await expect(page.getByRole('button',{name:/Press avanzado/})).toHaveCount(0);
});
test('valida campos sin enviar al backend (datos simulados)',async({page})=>{
 await mockBase(page);
 let posts=0;page.on('request',r=>{if(r.method()==='POST'&&new URL(r.url()).pathname==='/api/sesiones-realizadas')posts++;});await openForm(page);
 const rir=page.getByLabel('RIR ejercicio 1 serie 1');await rir.fill('11');await page.getByRole('button',{name:'Revisar registro'}).click();expect(await rir.evaluate((e:HTMLInputElement)=>e.validity.valid)).toBe(false);await expect(page.getByRole('alertdialog')).toHaveCount(0);expect(posts).toBe(0);
 await expect(rir).toHaveAttribute('aria-invalid','true');await expect(rir.locator('..')).toContainText('fuera del rango');await rir.fill('2');await expect(rir).toHaveAttribute('aria-invalid','false');
});
test('seis secciones accesibles en móvil, tablet y escritorio (datos simulados)',async({page})=>{
 await mockBase(page);
 for(const width of [320,390,768,1440]){
  await page.setViewportSize({width,height:900});await page.goto('/');await expect(page.getByRole('heading',{name:'Hola, Ana.'})).toBeVisible();
  const nav=page.getByRole('navigation',{name:'Navegación principal'});
  for(const label of ['Inicio','Rutinas','Ejercicios','Registrar','Historial','Usuarios']){
   const item=nav.getByRole('button',{name:label,exact:true});await expect(item).toBeVisible();
   const box=await item.boundingBox();expect(box).not.toBeNull();expect(box!.x).toBeGreaterThanOrEqual(0);expect(box!.x+box!.width).toBeLessThanOrEqual(width+1);
   await item.click();await expect(item).toHaveAttribute('aria-current','page');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
  }
 }
 await page.getByRole('navigation').getByRole('button',{name:'Ejercicios'}).focus();await expect(page.getByRole('navigation').getByRole('button',{name:'Ejercicios'})).toBeFocused();
});
test('sin conexión y error HTTP se muestran sin inventar datos (respuestas simuladas)',async({page})=>{
 await mockBase(page);
 await page.route('**/api/usuarios',r=>r.abort('connectionrefused'));await page.goto('/');await expect(page.getByRole('alert')).toContainText('No se pudo conectar');await expect(page.getByText('Volver a intentar')).toBeVisible();
 await page.unrouteAll({behavior:'wait'});await mockBase(page);await page.route('**/api/usuarios',r=>r.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:{codigo:'SERVICIO_NO_DISPONIBLE',mensaje:'Servicio de prueba no disponible'}})}));await page.reload();await expect(page.getByRole('alert')).toContainText('No pudimos completar la solicitud');
});
test('respuesta incierta conserva clave y solicitud al recargar (fallos simulados)',async({page})=>{
 await mockBase(page);
 const requests:{key:string;body:string|null}[]=[];const op=randomUUID(),session=randomUUID();
 await page.route('**/api/sesiones-realizadas',async route=>{if(route.request().method()!=='POST')return route.fallback();requests.push({key:route.request().headers()['idempotency-key'],body:route.request().postData()});if(requests.length===1)return route.abort('connectionreset');return route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:{codigo:'OPERACION_INCOMPLETA',mensaje:'Pendiente'},operacion_id:op,sesion_id:session,estado:'pendiente'})});});
 await page.route('**/api/operaciones/'+op,route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({id:op,sesion_id:session,estado:'pendiente',intentos:1,error_codigo:'MONGO_NO_DISPONIBLE'})}));
 await openForm(page);await page.getByRole('button',{name:'Revisar registro'}).click();await page.getByRole('button',{name:'Confirmar y guardar'}).click();await expect(page.getByText('Registro pendiente de confirmación')).toBeVisible();await expect(page.getByRole('button',{name:'Volver a enviar la misma solicitud'})).toBeVisible();
 await page.route('**/api/usuarios',route=>route.abort('connectionrefused'));
 await page.reload();await page.getByRole('navigation').getByRole('button',{name:'Registrar',exact:true}).click();await expect(page.getByText('Registro pendiente de confirmación')).toBeVisible();await page.getByRole('button',{name:'Volver a enviar la misma solicitud'}).click();await expect(page.getByRole('button',{name:'Consultar estado'})).toBeVisible();await page.getByRole('button',{name:'Consultar estado'}).click();await expect(page.getByText('Registro pendiente de confirmación')).toBeVisible();expect(requests).toHaveLength(2);expect(requests[0].key).toBe(requests[1].key);expect(requests[0].body).toBe(requests[1].body);await expect(page.getByText('Entrenamiento guardado.')).toHaveCount(0);
});
test('una respuesta 201 incompleta no se presenta como éxito (respuesta simulada)',async({page})=>{
 await mockBase(page);let key='';await page.route('**/api/sesiones-realizadas',route=>{if(route.request().method()!=='POST')return route.fallback();key=route.request().headers()['idempotency-key'];return route.fulfill({status:201,contentType:'application/json',body:JSON.stringify({sesion:{id:randomUUID(),usuario_id:'11111111-1111-4111-8111-111111111111',estado:'pendiente',realizada_en:'2026-11-18T12:00:00Z',id_sesion_planificada_grafo:null},bitacora:null,operacion_id:randomUUID()})});});
 await openForm(page);await page.getByRole('button',{name:'Revisar registro'}).click();await page.getByRole('button',{name:'Confirmar y guardar'}).click();await expect(page.getByText('Registro pendiente de confirmación')).toBeVisible();await expect(page.getByText('Entrenamiento guardado.')).toHaveCount(0);expect(key).toMatch(/^[0-9a-f-]{36}$/);expect(await page.evaluate(()=>JSON.parse(sessionStorage.getItem('fitgraph.pending-training.v1')||'null').key)).toBe(key);
});
test('la confirmación permanece visible durante la actualización del historial (respuesta simulada)',async({page})=>{
 await mockBase(page);let posts=0;const id=randomUUID();await page.route('**/api/sesiones-realizadas',async route=>{if(route.request().method()!=='POST')return route.fallback();posts++;const body=route.request().postDataJSON();return route.fulfill({status:201,contentType:'application/json',body:JSON.stringify({sesion:{id,usuario_id:body.usuario_id,estado:'completada',realizada_en:body.realizada_en,id_sesion_planificada_grafo:null},bitacora:{sesion_id:id,version:1,...body.bitacora},operacion_id:randomUUID()})});});
 await openForm(page);await page.getByRole('button',{name:'Revisar registro'}).click();await page.getByRole('button',{name:'Confirmar y guardar'}).evaluate((el:HTMLElement)=>{el.click();el.click();});await expect(page.getByText('Entrenamiento guardado.')).toBeVisible();await expect(page.getByRole('button',{name:'Ver detalle'})).toBeVisible();expect(posts).toBe(1);
});
test('muestra el envío antes de confirmar el registro (respuesta simulada)',async({page})=>{
 await mockBase(page);const id=randomUUID();
 await page.route('**/api/sesiones-realizadas',async route=>{if(route.request().method()!=='POST')return route.fallback();const body=route.request().postDataJSON();await new Promise(resolve=>setTimeout(resolve,500));return route.fulfill({status:201,contentType:'application/json',body:JSON.stringify({sesion:{id,usuario_id:body.usuario_id,estado:'completada',realizada_en:body.realizada_en,id_sesion_planificada_grafo:null},bitacora:{sesion_id:id,version:1,...body.bitacora},operacion_id:randomUUID()})});});
 await openForm(page);await page.getByRole('button',{name:'Revisar registro'}).click();await page.getByRole('button',{name:'Confirmar y guardar'}).click();await expect(page.getByText('Guardando entrenamiento…')).toBeVisible();await expect(page.getByText('Entrenamiento guardado.')).toBeVisible();
});
test('selección de usuario se conserva al navegar (datos simulados)',async({page})=>{
 await mockBase(page);await page.goto('/');await expect(page.getByRole('heading',{name:'Hola, Ana.'})).toBeVisible();await page.getByRole('navigation').getByRole('button',{name:'Usuarios'}).click();await page.getByRole('button',{name:/Luis demo/}).click();await page.getByRole('navigation').getByRole('button',{name:'Rutinas'}).click();await expect(page.getByLabel('Usuario de demostración')).toHaveValue('33333333-3333-4333-8333-333333333333');await expect(page.getByRole('button',{name:/Torso en gimnasio/})).toContainText('CATÁLOGO');
});
test('el detalle presenta la versión y el estado devueltos por la API (respuesta simulada)',async({page})=>{
 await mockBase(page);const id=randomUUID();const session={id,usuario_id:'11111111-1111-4111-8111-111111111111',estado:'completada',realizada_en:'2026-11-18T12:00:00Z',id_sesion_planificada_grafo:null};
 await page.route('**/api/sesiones-realizadas',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({sesiones:[session]})}));
 await page.route('**/api/sesiones-realizadas/'+id,r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({sesion:session,bitacora:{sesion_id:id,version:2,ejercicios:[{id_ejercicio_grafo:'EX-01',series:[{numero:1,repeticiones:10,carga_kg:20,rir:2}]}]},planificacion:null,conocimiento:[],advertencias:[]})}));
 await page.goto('/');await expect(page.getByRole('heading',{name:'Hola, Ana.'})).toBeVisible();await page.getByRole('navigation').getByRole('button',{name:'Historial'}).click();await page.getByRole('button',{name:new RegExp(id.slice(0,8))}).click();await expect(page.getByRole('heading',{name:'Detalle de la sesión'})).toBeVisible();await expect(page.getByText('VERSIÓN BITÁCORA').locator('..')).toContainText('2');await expect(page.getByText('Completada',{exact:false})).toBeVisible();
});
test('navega y consulta una sesión recién enviada (recorrido simulado sin evidencia)',async({page})=>{
 await mockBase(page);const id=randomUUID();let stored:Record<string,unknown>|null=null;const problems:string[]=[];page.on('pageerror',e=>problems.push(e.message));
 await page.route('**/api/sesiones-realizadas',route=>{
  if(route.request().method()==='POST'){const payload=route.request().postDataJSON();const session={id,usuario_id:payload.usuario_id,estado:'completada',realizada_en:payload.realizada_en,id_sesion_planificada_grafo:payload.sesion_planificada_grafo_id};const detail={sesion_id:id,version:1,...payload.bitacora};stored={sesion:session,bitacora:detail};return route.fulfill({status:201,contentType:'application/json',body:JSON.stringify({...stored,operacion_id:randomUUID()})});}
  return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({sesiones:stored?[stored.sesion]:[]})});
 });
 await page.route('**/api/sesiones-realizadas/'+id,route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({...stored,planificacion:null,conocimiento:[],advertencias:[]})}));
 await openForm(page);await page.getByPlaceholder('Agrega una nota sobre tu entrenamiento…').fill('Prueba de interfaz simulada');await page.getByRole('button',{name:'Revisar registro'}).click();await page.getByRole('button',{name:'Confirmar y guardar'}).click();await expect(page.getByText('Entrenamiento guardado.')).toBeVisible();await page.getByRole('navigation').getByRole('button',{name:'Historial'}).click();await page.getByRole('button',{name:new RegExp(id.slice(0,8))}).click();await expect(page.getByRole('heading',{name:'Detalle de la sesión'})).toBeVisible();await expect(page.getByText('Prueba de interfaz simulada')).toBeVisible();expect(problems).toEqual([]);
});
