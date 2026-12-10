import type {
  ApprovalRequest,
  ApprovalResponse,
  QuestionRequest,
  QuestionResult,
} from '#/interaction';

export type { XYCodeErrorPayload } from '#/errors';

export type { Event, ToolResultEvent } from '@xy-code/agent-core-v2/events';

export { MCP_OAUTH_AUTHORIZATION_URL_TOOL_UPDATE } from '@xy-code/agent-core-v2/tool/toolContract';

export type { AgentStatusUpdatedEvent } from '@xy-code/agent-core-v2/features/usage/agent/usageEvents';
export type { EnvironmentStatusChangedEvent } from '@xy-code/agent-core-v2/agent/environmentBinding/environmentEvents';
export type { SessionMetaUpdatedEvent } from '@xy-code/agent-core-v2/session/sessionMetadata/sessionMetaEvents';
export type { GoalUpdatedEvent } from '@xy-code/agent-core-v2/features/goal/goalOps';
export type { SkillActivatedEvent } from '@xy-code/agent-core-v2/features/skill/skillOps';
export type { PluginCommandActivatedEvent } from '@xy-code/agent-core-v2/agent/pluginCommand/pluginCommand';
export type { ErrorEvent, WarningEvent } from '@xy-code/agent-core-v2/errors';
export type { UsageStatus } from '@xy-code/agent-core-v2/features/usage/agent/usage';

export type {
  TurnStartedEvent,
  TurnStepStartedEvent,
  TurnStepCompletedEvent,
  TurnStepRetryingEvent,
  TurnStepInterruptedEvent,
  TurnStepStreamResetEvent,
  TurnEndReason,
} from '@xy-code/agent-core-v2/agent/loop/turnEvents';
export type { TurnEndedEvent } from '@xy-code/agent-core-v2/agent/loop/turnOps';

export type {
  AssistantDeltaEvent,
  ThinkingDeltaEvent,
} from '@xy-code/agent-core-v2/agent/loop/turnEvents';

export type { HookResultEvent } from '@xy-code/agent-core-v2/features/externalHooks/agent/agentExternalHooksService';

export type {
  ToolCallStartedEvent,
  ToolCallDeltaEvent,
  ToolUpdatedEvent,
} from '@xy-code/agent-core-v2/agent/toolExecutor/toolExecutorEvents';
export type { McpOAuthAuthorizationUrlUpdateData } from '@xy-code/agent-core-v2/agent/mcp/tools/auth';

export type { ToolCallRequest, ToolCallResponse } from '#/interaction';

export type {
  ToolListUpdatedEvent,
  McpServerStatusEvent,
} from '@xy-code/agent-core-v2/agent/toolExecutor/toolExecutorEvents';
export type {
  ToolListUpdatedReason,
  McpServerStatusPayload,
} from '@xy-code/agent-core-v2/agent/mcp/mcpEvents';

export type { ApprovalRequest, ApprovalScope } from '#/interaction';
export type { ApprovalDecision, ApprovalResponse } from '#/interaction';

export type { ToolInputDisplay } from '@xy-code/agent-core-v2/tool/toolInputDisplay';

export type {
  QuestionRequest,
  QuestionItem,
  QuestionOption,
  QuestionAnswerMethod,
  QuestionAnswers,
  QuestionResponse,
  QuestionResult,
} from '#/interaction';

export type {
  SubagentSpawnedEvent,
  SubagentStartedEvent,
  SubagentCompletedEvent,
  SubagentFailedEvent,
  SubagentCancelledEvent,
} from '@xy-code/agent-core-v2/session/subagent/mirrorAgentRun';
export type { SubagentSuspendedEvent } from '@xy-code/agent-core-v2/features/swarm/session/sessionSwarmService';

export type {
  CompactionStartedEvent,
  CompactionBlockedEvent,
  CompactionCancelledEvent,
  CompactionCompletedEvent,
} from '@xy-code/agent-core-v2/agent/fullCompaction/compactionOps';
export type { CompactionResult } from '@xy-code/agent-core-v2/agent/fullCompaction/types';

export type {
  BackgroundTaskStartedEvent,
  BackgroundTaskTerminatedEvent,
} from '@xy-code/agent-core-v2/agent/task/types';

export type { CronFiredEvent } from '@xy-code/agent-core-v2/features/cron/cronOps';

export type MaybePromise<T> = T | Promise<T>;

export type ApprovalHandler = (request: ApprovalRequest) => MaybePromise<ApprovalResponse>;

export type QuestionHandler = (request: QuestionRequest) => MaybePromise<QuestionResult>;

/**
 * Called after a call was rejected because another client updated the
 * session, the session was reloaded from disk, and before the call is retried.
 */
export type StaleReloadHandler = () => Promise<void>;
