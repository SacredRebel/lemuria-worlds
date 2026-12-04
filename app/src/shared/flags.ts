import { readRuntimeConfig } from './runtime-config';
// The switch controls visibility only. It never enables real-money actions.
export const runtimeConfig = readRuntimeConfig(import.meta.env);
export const FINANCE_PAGES = runtimeConfig.financePages;
