import {getCache} from '@vercel/functions';
import {roomService} from '../service.mjs';

const api=roomService(()=>getCache());
export default api;
