import { defineConfig } from '@playwright/test';
export default defineConfig({
 testDir: '.', testMatch: 'landing.spec.mjs', workers: 1, retries: 0,
 outputDir: `${process.env.VERIFY_EVIDENCE}/browser`,
 reporter: [['list'],['json',{outputFile: `${process.env.VERIFY_EVIDENCE}/results.json`}]],
 use: {baseURL: 'http://127.0.0.1:18340', trace: 'retain-on-failure', screenshot: 'only-on-failure', serviceWorkers: 'block'},
 projects: [{name:'escritorio',use:{viewport:{width:1440,height:900}}},{name:'movil',use:{viewport:{width:390,height:844}}}]
});
