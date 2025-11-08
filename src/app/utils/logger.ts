import { envVars } from "../config/env";

/**
 * Logger utility that only logs in development mode
 */
/* eslint-disable no-console */
export const logger = {
  log: (...args: unknown[]) => {
    if (envVars.NODE_ENV === "development") {
      console.log(...args);
    }
  },
  error: (...args: unknown[]) => {
    if (envVars.NODE_ENV === "development") {
      console.error(...args);
    }
  },
  warn: (...args: unknown[]) => {
    if (envVars.NODE_ENV === "development") {
      console.warn(...args);
    }
  },
  info: (...args: unknown[]) => {
    if (envVars.NODE_ENV === "development") {
      console.info(...args);
    }
  },
  debug: (...args: unknown[]) => {
    if (envVars.NODE_ENV === "development") {
      console.debug(...args);
    }
  },
};

