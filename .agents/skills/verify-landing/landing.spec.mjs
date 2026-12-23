import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { apiTarget } from './guard.mjs';
const evidence = process.env.VERIFY_EVIDENCE;
const target = apiTarget(process.env.VERIFY_API).href;
const prod = 'https://staff.vecinoclub.cl/api/v1/leads';
const pages = JSON.parse(fs.readFileSync(`${evidence}/pages.json`));
let problems;
test.beforeEach(async ({context,page}) => {
 problems = [];
 page.on('pageerror',e => problems.push(String(e)));
 page.on('console',m => {if(m.type()==='error' && !/^Failed to load resource: the server responded with a status of (422|429) \(.*\)$/.test(m.text())) problems.push(m.text());});
 page.on('response',r => {if(r.status()>=400 && !(r.url()===prod && [422,429].includes(r.status()))) problems.push(`${r.status()} ${r.url()}`);});
 await context.route('**/*',async route => {
  const url = new URL(route.request().url());
  if(url.hostname === 'staff.vecinoclub.cl') {
   if(url.href !== prod) { problems.push(`Petición prohibida: ${url}`); return route.abort(); }
   // Todo envío esperado debe tener una interceptación específica en su prueba.
   problems.push('Envío sin escenario'); return route.abort();
  }
  return route.continue();
 });
});
test.afterEach(async () => { expect(problems).toEqual([]); });
for(const file of pages) test(`página ${file}`,async ({page},info) => {
 const response = await page.goto('/'+file);
 expect(response.status()).toBe(200);
 await expect(page.locator('meta[name="description"]')).toHaveAttribute('content',/\S/);
 for(const prop of ['og:title','og:description','og:url','og:image']) await expect(page.locator(`meta[property="${prop}"]`)).toHaveAttribute('content',/\S/);
 for(const image of await page.locator('img').all()) await image.scrollIntoViewIfNeeded();
 await page.evaluate(async () => {await Promise.all([...document.images].map(i => i.decode()));});
 expect(await page.locator('img').evaluateAll(imgs => imgs.every(i => i.complete && i.naturalWidth>0))).toBe(true);
 if(info.project.name==='movil') expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 const links = await page.locator('a[href]').evaluateAll(as=>as.map(a=>a.href));
 for(const href of new Set(links)) {
  const u = new URL(href);
  if(!['127.0.0.1','vecinoclub.cl','www.vecinoclub.cl'].includes(u.hostname)) continue;
  const r = await page.request.get(u.pathname+u.search);
  expect(r.ok(),href).toBe(true);
  if(u.hash) {
   const text = await r.text();
   expect(text,href).toMatch(new RegExp(`(?:id|name)=["']${decodeURIComponent(u.hash.slice(1)).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}["']`));
  }
 }
 await page.screenshot({path:`${evidence}/${info.project.name}-${file.replaceAll('/','-')}.png`,fullPage:true});
});
async function fill(page,email='verify@example.com') {
 await page.locator('[name=business_name]').fill('verify-landing navegador');
 await page.locator('[name=contact_email]').fill(email);
 await page.locator('[name=phone]').fill('912345678');
}
test('validación impide envíos inválidos',async ({page})=>{
 let sent=0; await page.route(prod,route=>{sent++;return route.abort();});
 await page.goto('/contacto');
 const submit=page.getByRole('button',{name:'Enviar solicitud'});
 await submit.click();
 await expect(page.locator('[aria-invalid=true]')).toHaveCount(3);
 await fill(page); await page.locator('[name=contact_email]').fill('invalido'); await submit.click();
 await expect(page.locator('[name=contact_email]')).toHaveAttribute('aria-invalid','true');
 for(const phone of ['812345678','91234567','9123456789']) {
  await fill(page); await page.locator('[name=phone]').fill(phone); await submit.click();
  await expect(page.locator('[name=phone]')).toHaveAttribute('aria-invalid','true');
 }
 expect(sent).toBe(0);
});
for(const status of [201,422,429]) test(`formulario respuesta ${status}`,async ({page},info)=>{
 await page.route(prod,async route=>{
  let body;
  if(status===201) body=fs.readFileSync(`${evidence}/curl-valid.body`,'utf8');
  else if(status===422) {
   const response=await route.fetch({url:target,method:'POST',headers:{'Content-Type':'application/json',Origin:'https://vecinoclub.cl'},postData:JSON.stringify({}),maxRedirects:0});
   expect(response.status()).toBe(422); body=await response.text();
  } else body=JSON.stringify({error:{code:'RATE_LIMIT_EXCEEDED',message:'Demasiados intentos'}});
  await info.attach(`api-${status}`,{body,contentType:'application/json'});
  // Interceptada: el navegador recibe el contrato del backend sin contactar producción.
  await route.fulfill({status,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'http://127.0.0.1:18340'},body});
 });
 await page.goto('/contacto'); await fill(page); await page.getByRole('button',{name:'Enviar solicitud'}).click();
 const message=status===201?JSON.parse(fs.readFileSync(`${evidence}/curl-valid.body`)).data.message:status===422?'Revisa los datos marcados e inténtalo de nuevo.':'Ya recibimos tu solicitud; te contactaremos pronto.';
 await expect(page.locator('#contact-status')).toHaveText(message);
 await expect(page.getByRole('button',{name:'Enviar solicitud'})).toBeEnabled();
 await page.screenshot({path:`${evidence}/${info.project.name}-form-${status}.png`,fullPage:true});
});
