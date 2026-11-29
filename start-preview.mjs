if (process.env.NODE_ENV === 'test') throw new Error('Do not deploy test mode');
process.env.NODE_ENV='production';
await import('./server.mjs');
