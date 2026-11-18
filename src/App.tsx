import {useEffect,useState} from 'react';
import {api} from './api';
import {useResource} from './hooks';
import {Layout,type Page} from './components/Layout';
import {Empty,ErrorBox,Loading} from './components/UI';
import {Dashboard,ExercisesPage,HistoryPage,RoutinesPage,UsersPage} from './pages/Browse';
import {Register} from './pages/Register';

export default function App(){
 const [page,setPage]=useState<Page>('dashboard'),[selected,setSelected]=useState(()=>localStorage.getItem('fitgraph.user')||''),[historyId,setHistoryId]=useState<string|null>(null),[initialPlan,setInitialPlan]=useState('');
 const users=useResource(api.users),routines=useResource(api.routines),exercises=useResource(api.exercises),sessions=useResource(api.sessions),health=useResource(api.health);
 useEffect(()=>{if(users.data&&!users.data.usuarios.some(u=>u.id===selected&&u.activo)){const first=users.data.usuarios.find(u=>u.alias==='Ana demo'&&u.activo)||users.data.usuarios.find(u=>u.activo);if(first)setSelected(first.id);}},[users.data,selected]);
 useEffect(()=>{if(selected)localStorage.setItem('fitgraph.user',selected);},[selected]);
 useEffect(()=>{const timer=setInterval(health.refresh,15000);return()=>clearInterval(timer);},[health.refresh]);
 const user=users.data?.usuarios.find(u=>u.id===selected)||null;
 const navigate=(p:Page)=>{setPage(p);setHistoryId(null);if(p==='register')setInitialPlan('');window.scrollTo(0,0);};
 const openSession=(id:string)=>{setHistoryId(id);setPage('history');window.scrollTo(0,0);};
 const onPlan=(id:string)=>{setInitialPlan(id);setPage('register');window.scrollTo(0,0);};
 const entries=[users,routines,exercises,sessions];
 const errors=entries.filter(r=>r.error&&!r.data).map(r=>r.error);
 const staleErrors=entries.filter(r=>r.error&&r.data).map(r=>r.error);
 const loading=entries.some(r=>r.loading&&!r.data);
 const showPending=page==='register'&&!!sessionStorage.getItem('fitgraph.pending-training.v1');
 const resources={user,users:users.data?.usuarios||[],routines:routines.data?.rutinas||[],exercises:(exercises.data?.ejercicios||[]).map(x=>x.ejercicio),sessions:sessions.data?.sesiones||[],navigate,setSelected,onPlan,openSession,error:'',loading:false};
 return <Layout page={page} onNavigate={navigate} user={user} users={resources.users} onSelect={id=>{setSelected(id);setHistoryId(null);}}>
 <div className="demo-strip"><span className="demo-square"/> PROTOTIPO ACADÉMICO LOCAL <span>·</span> Datos ficticios, sin inicio de sesión</div>
 {staleErrors.length>0&&<div className="notice warning" role="status">No se pudieron actualizar algunos datos. Se muestran los últimos resultados cargados.</div>}
 {errors.length&&!showPending?<ErrorBox message={errors[0]} onRetry={()=>{users.refresh();routines.refresh();exercises.refresh();sessions.refresh();health.refresh();}}/>:loading&&!showPending?<Loading/>:!user&&!showPending?<Empty title="Selecciona un usuario" description="No se encontraron usuarios activos de demostración."/>:<>
 {page==='dashboard'&&<Dashboard {...resources}/>}{page==='users'&&<UsersPage {...resources}/>}{page==='routines'&&<RoutinesPage {...resources}/>}{page==='exercises'&&<ExercisesPage {...resources}/>}{page==='history'&&<HistoryPage user={user} sessions={resources.sessions} selected={historyId} onSelect={setHistoryId}/>}{page==='register'&&<Register user={user} routines={resources.routines} exercises={resources.exercises} initialPlan={initialPlan} onSaved={sessions.refresh} onView={openSession}/>}
 </>}</Layout>
}
