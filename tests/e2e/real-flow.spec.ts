import {test,expect} from '@playwright/test';
import {randomUUID} from 'node:crypto';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';

test('recorrido real de las seis pantallas con evidencia auténtica',async({page,request})=>{
 for(const [name,port,hostPort] of [['postgres','5432/tcp','55432'],['mongodb','27017/tcp','57017'],['neo4j','7687/tcp','57687']]){
  const info=JSON.parse(execFileSync('docker',['inspect',`fitgraph3-local-${name}-1`],{encoding:'utf8'}))[0];
  expect(info.Config.Labels['com.docker.compose.project']).toBe('fitgraph3-local');expect(info.State.Running).toBe(true);expect(info.NetworkSettings.Ports[port].some((p:{HostIp:string;HostPort:string})=>p.HostIp==='127.0.0.1'&&p.HostPort===hostPort)).toBe(true);
 }
 const health=await request.get('http://127.0.0.1:5173/api/health');expect(health.status()).toBe(200);
 const stamp=new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID().slice(0,8);
 const folder=resolve('../FitGraph-context/fuentes-locales/evidencias-2c2',stamp);mkdirSync(folder,{recursive:true});
 const capture=async(name:string)=>page.screenshot({path:resolve(folder,name),fullPage:true,animations:'disabled'});
 const failures:string[]=[];page.on('pageerror',e=>failures.push(e.message));page.on('console',m=>{if(m.type()==='error')failures.push(m.text());});
 let posts=0; const keys:string[]=[];page.on('request',r=>{if(r.method()==='POST'&&new URL(r.url()).pathname==='/api/sesiones-realizadas'){posts++;keys.push(r.headers()['idempotency-key']);}});
 await page.goto('/');await expect(page.getByRole('heading',{name:'Hola, Ana.'})).toBeVisible();await expect(page.getByText('API conectada')).toHaveCount(0);await capture('Figura_01_Inicio.png');
 await page.getByRole('navigation',{name:'Navegación principal'}).getByRole('button',{name:'Usuarios'}).click();await expect(page.getByRole('heading',{name:'Usuarios',exact:true})).toBeVisible();await page.getByRole('button',{name:/Ana demo/}).click();await expect(page.getByRole('button',{name:/Ana demo/})).toContainText('Seleccionado');await capture('Figura_02_Usuarios.png');
 await page.getByRole('navigation').getByRole('button',{name:'Rutinas'}).click();await expect(page.getByRole('heading',{name:'Rutinas',exact:true})).toBeVisible();await expect(page.getByRole('button',{name:/Torso en gimnasio/})).toContainText('TU RUTINA');await capture('Figura_03_Rutinas.png');
 await page.getByRole('button',{name:/Torso en gimnasio/}).click();await expect(page.getByRole('heading',{name:'Torso en gimnasio'})).toBeVisible();await expect(page.getByText('SESIÓN PLANIFICADA · S001')).toBeVisible();
 await page.getByRole('navigation').getByRole('button',{name:'Ejercicios'}).click();await expect(page.getByRole('heading',{name:'Ejercicios',exact:true})).toBeVisible();await capture('Figura_04_Ejercicios.png');
 await page.getByPlaceholder('Buscar ejercicio').fill('mancuernas');await expect(page.getByRole('button',{name:/Press con mancuernas/})).toBeVisible();await page.getByRole('button',{name:/Press con mancuernas/}).click();await expect(page.getByRole('heading',{name:'Relaciones del ejercicio'})).toBeVisible();await expect(page.getByText('Pectoral',{exact:true})).toBeVisible();
 await page.getByRole('navigation').getByRole('button',{name:'Registrar',exact:true}).click();await expect(page.getByRole('heading',{name:'Registrar entrenamiento'})).toBeVisible();await expect(page.getByRole('textbox',{name:'Usuario seleccionado'})).toHaveValue('Ana demo');
 const plan=page.locator('select').filter({has:page.locator('option[value="S001"]')});await expect(plan).toBeVisible();await plan.selectOption('S001');
 await page.getByLabel('Ejercicio 1',{exact:true}).selectOption('EX-01');await page.getByLabel('Repeticiones ejercicio 1 serie 1').fill('11');await page.getByLabel('Carga ejercicio 1 serie 1').fill('23.5');await page.getByLabel('RIR ejercicio 1 serie 1').fill('2');
 const marker='E2E 2C.2 '+randomUUID();await page.getByPlaceholder('Agrega una nota sobre tu entrenamiento…').fill(marker);await page.evaluate(()=>window.scrollTo(0,0));await expect.poll(()=>page.evaluate(()=>window.scrollY)).toBe(0);await capture('Figura_05_Registro.png');
 await page.getByRole('button',{name:'Revisar registro'}).click();await expect(page.getByRole('alertdialog')).toBeVisible();
 const response=page.waitForResponse(r=>r.request().method()==='POST'&&new URL(r.url()).pathname==='/api/sesiones-realizadas');
 await page.getByRole('button',{name:'Confirmar y guardar'}).evaluate((el:HTMLElement)=>{el.click();el.click();});
 const saved=await response;expect(saved.status()).toBe(201);const body=await saved.json();expect(body.sesion.estado).toBe('completada');expect(body.bitacora.observaciones).toBe(marker);expect(body.bitacora.ejercicios[0].series[0].repeticiones).toBe(11);
 writeFileSync(resolve(folder,'respuesta_backend_sin_credenciales.json'),JSON.stringify({http_status:saved.status(),sesion:{id:body.sesion.id,estado:body.sesion.estado,id_sesion_planificada_grafo:body.sesion.id_sesion_planificada_grafo},bitacora:body.bitacora},null,2),'utf8');
 await expect(page.getByText('Entrenamiento guardado.')).toBeVisible();expect(posts).toBe(1);expect(keys[0]).toMatch(/^[0-9a-f-]{36}$/);await capture('Figura_06_Confirmacion.png');
 await page.getByRole('navigation').getByRole('button',{name:'Historial'}).click();await expect(page.getByRole('heading',{name:'Historial',exact:true})).toBeVisible();const row=page.getByRole('button',{name:new RegExp(body.sesion.id.slice(0,8))});await expect(row).toBeVisible();await capture('Figura_07_Historial.png');
 await row.click();await expect(page.getByRole('heading',{name:'Detalle de la sesión'})).toBeVisible();await expect(page.getByText(marker)).toBeVisible();await expect(page.getByRole('cell',{name:'23.5 kg'})).toBeVisible();await expect(page.getByText('Torso A',{exact:true})).toBeVisible();await capture('Figura_08_Detalle_integrado.png');
 const count=await request.get('http://127.0.0.1:5173/api/sesiones-realizadas');const sessions=(await count.json()).sesiones;expect(sessions.filter((s:{id:string})=>s.id===body.sesion.id)).toHaveLength(1);
 expect(failures).toEqual([]);console.log(`EVIDENCIAS=${folder}`);console.log(`E2E_SESION_FICTICIA=${body.sesion.id}`);
});
