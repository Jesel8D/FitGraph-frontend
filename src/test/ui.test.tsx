import {describe,expect,it,vi} from 'vitest';
import {fireEvent,render,screen,cleanup} from '@testing-library/react';
import {afterEach} from 'vitest';
import {ErrorBox,Status} from '../components/UI';
afterEach(cleanup);
describe('componentes',()=>{
 it('renderiza un estado pendiente explícito',()=>{render(<Status value="pendiente"/>);expect(screen.getByText('pendiente')).toBeInTheDocument();});
 it('muestra errores y permite volver a intentar',()=>{const fn=vi.fn();render(<ErrorBox message="Conexión no disponible" onRetry={fn}/>);expect(screen.getByRole('alert')).toHaveTextContent('Conexión no disponible');fireEvent.click(screen.getByRole('button',{name:'Volver a intentar'}));expect(fn).toHaveBeenCalledOnce();});
});
