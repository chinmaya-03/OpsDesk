export const getHealth = (req, res) => {
    res.status(200).json({
        status: 'ok',
        service: 'opsdesk-api',
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
    });
};