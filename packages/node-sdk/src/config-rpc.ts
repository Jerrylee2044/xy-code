import { resolveConfigPath } from '@xy-code/agent-core-v2';
import { z } from 'zod';

import { parseConfigString } from '#/config/index';
import { ErrorCodes, XYCodeError } from '#/errors';

export type XYCodeConfigValidationPathSegment = string | number;

export interface XYCodeConfigValidationIssue {
  readonly path: readonly XYCodeConfigValidationPathSegment[];
  readonly message: string;
}

export interface ResolveXYCodeConfigPathInput {
  readonly homeDir?: string | undefined;
  readonly configPath?: string | undefined;
}

export interface ValidateXYCodeConfigTomlInput {
  readonly text: string;
  readonly filePath?: string | undefined;
}

export interface XYCodeConfigRpc {
  resolveConfigPath(input?: ResolveXYCodeConfigPathInput): Promise<string>;
  validateConfigToml(input: ValidateXYCodeConfigTomlInput): Promise<void>;
}

export class XYCodeConfigRpcClient implements XYCodeConfigRpc {
  async resolveConfigPath(input: ResolveXYCodeConfigPathInput = {}): Promise<string> {
    return resolveConfigPath(input);
  }

  async validateConfigToml(input: ValidateXYCodeConfigTomlInput): Promise<void> {
    try {
      parseConfigString(input.text, input.filePath);
    } catch (error) {
      const validationIssues = extractValidationIssues(error);
      if (validationIssues !== undefined) {
        throw toConfigValidationError(error, validationIssues);
      }
      throw error;
    }
  }
}

export function createXYCodeConfigRpc(): XYCodeConfigRpc {
  return new XYCodeConfigRpcClient();
}

function toConfigValidationError(
  error: unknown,
  validationIssues: readonly XYCodeConfigValidationIssue[],
): XYCodeError {
  const details =
    error instanceof XYCodeError && error.details !== undefined
      ? { ...error.details, validationIssues }
      : { validationIssues };

  if (error instanceof XYCodeError) {
    return new XYCodeError(error.code, error.message, { details });
  }

  const message = error instanceof Error ? error.message : String(error);
  return new XYCodeError(ErrorCodes.CONFIG_INVALID, message, { details });
}

function extractValidationIssues(error: unknown): readonly XYCodeConfigValidationIssue[] | undefined {
  const zodError = findZodError(error);
  if (zodError === undefined) return undefined;
  return zodError.issues.map((issue) => ({
    path: issue.path.map((segment) =>
      typeof segment === 'number' ? segment : String(segment),
    ),
    message: issue.message,
  }));
}

function findZodError(error: unknown): z.ZodError | undefined {
  if (error instanceof z.ZodError) return error;
  if (error instanceof Error && error.cause instanceof z.ZodError) return error.cause;
  return undefined;
}
