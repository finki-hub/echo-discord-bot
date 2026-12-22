import { createLogger, format, transports } from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';

const formatLogLine = ({
  level,
  message,
  timestamp,
}: {
  level: string;
  message: unknown;
  timestamp?: unknown;
}) => `${String(timestamp)} - ${level}: ${String(message)}`;

/* eslint-disable @typescript-eslint/no-unsafe-class-instance-assignment -- winston types its transports as interfaces, so they don't count as TransportStream instances */
export const logger = createLogger({
  transports: [
    new transports.Console({
      format: format.combine(
        format.timestamp({
          format: 'YYYY-MM-DD HH:mm:ss',
        }),
        format.errors({
          stack: true,
        }),
        format.colorize({
          colors: {
            debug: 'gray',
            error: 'red',
            http: 'blue',
            info: 'green',
            silly: 'magenta',
            verbose: 'cyan',
            warn: 'yellow',
          },
        }),
        format.printf(formatLogLine),
      ),
      handleExceptions: true,
      level: 'info',
    }),
    new DailyRotateFile({
      datePattern: 'YYYY-MM-DD',
      filename: 'logs/bot-%DATE%.log',
      format: format.combine(
        format.timestamp({
          format: 'YYYY-MM-DD HH:mm:ss',
        }),
        format.errors({
          stack: true,
        }),
        format.printf(formatLogLine),
      ),
      handleExceptions: true,
      level: 'debug',
      maxFiles: '30d',
      maxSize: '20m',
    }),
  ],
});
/* eslint-enable @typescript-eslint/no-unsafe-class-instance-assignment -- end of winston transports */

// Discord errors carry the request URL, which can contain an interaction token,
// so only the stacks are logged, never the whole error.
const formatError = (error: unknown): string => {
  if (!(error instanceof Error)) {
    return String(error);
  }

  const details = error.stack ?? error.message;

  return error.cause === undefined
    ? details
    : `${details}\nCaused by: ${formatError(error.cause)}`;
};

export const logError = (message: string, error: unknown) => {
  logger.error(`${message}\n${formatError(error)}`);
};
