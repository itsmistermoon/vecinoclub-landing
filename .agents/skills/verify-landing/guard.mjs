export function apiTarget(value) {
 const u = new URL(value);
 const host = u.hostname.toLowerCase().replace(/\.$/, '');
 if (['staff.vecinoclub.cl','vecinoclub.cl','www.vecinoclub.cl'].includes(host)) throw Error('Producción prohibida');
 if (u.username || u.password || u.search || u.hash) throw Error('URL no autorizada');
 if (!(u.href === 'https://staff-staging.vecinoclub.cl/api/v1/leads' ||
   (u.protocol === 'http:' && ['127.0.0.1','localhost'].includes(host) && u.port === '18342' && u.pathname === '/v1/leads'))) throw Error('Destino no autorizado');
 return u;
}
