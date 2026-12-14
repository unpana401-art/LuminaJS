const fs = require('node:fs');
const path = require('node:path');

const logsDir = path.join(process.cwd(), 'logs');
const logFile = path.join(logsDir, 'luminajs.log');
const MAX_LOG_SIZE = 512 * 1024;

function writeLog(level, message, error) {
    try {
        if (!fs.existsSync(logsDir)) {
            fs.mkdirSync(logsDir, { recursive: true });
        }

        if (fs.existsSync(logFile) && fs.statSync(logFile).size >= MAX_LOG_SIZE) {
            const previousFile = path.join(logsDir, 'luminajs.previous.log');
            if (fs.existsSync(previousFile)) fs.unlinkSync(previousFile);
            fs.renameSync(logFile, previousFile);
        }

        const details = error
            ? ' | Error: ' + String(error.message || error).replace(/[\r\n]+/g, ' ').slice(0, 500)
            : '';
        const line = '[' + new Date().toISOString() + '] [' + level + '] ' +
            String(message).replace(/[\r\n]+/g, ' ').slice(0, 500) + details + '\n';

        fs.appendFileSync(logFile, line, 'utf8');
        console.log(line.trim());
    } catch (writeError) {
        console.error('No se pudo escribir el log:', writeError.message);
    }
}

function info(message) {
    writeLog('INFO', message);
}

function warn(message) {
    writeLog('WARN', message);
}

function error(message, err) {
    writeLog('ERROR', message, err);
}

function getRecentLogs(limit = 15) {
    try {
        if (!fs.existsSync(logFile)) return [];
        return fs.readFileSync(logFile, 'utf8').trim().split('\n').filter(Boolean).slice(-limit);
    } catch (err) {
        error('No se pudieron leer los logs', err);
        return [];
    }
}

module.exports = { info, warn, error, getRecentLogs };
