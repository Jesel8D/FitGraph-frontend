import {defineConfig} from '@playwright/test';
import {existsSync} from 'node:fs';
const installedChrome=process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':'';
const executable=process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || (installedChrome&&existsSync(installedChrome)?installedChrome:undefined);
export default defineConfig({
  testDir:'./tests/e2e', timeout:45000, workers:1, fullyParallel:false,
  reporter:'list', use:{baseURL:'http://127.0.0.1:5173',headless:true,viewport:{width:1440,height:1000},launchOptions:executable?{executablePath:executable}:{}},
});
