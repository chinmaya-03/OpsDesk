import app from './app.js';
import env from './config/env.js';

app.listen(env.port, () => {
    console.log(`OpsDesk API running on http://localhost:${env.port} [${env.nodeEnv}]`);
});