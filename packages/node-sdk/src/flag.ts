import type {
  FlagDefinitionInput,
  FlagId,
} from '@xy-code/agent-core-v2/app/flag/flagRegistry';

export {
  BETA_MASTER_CONFIG_KEY,
  MASTER_ENV,
} from '@xy-code/agent-core-v2/app/flag/experimentalConfig';
export type { ExperimentalBucketConfig } from '@xy-code/agent-core-v2/app/flag/experimentalConfig';
export { EXPERIMENTAL_PROFILES } from '@xy-code/agent-core-v2/app/flag/flagRegistry';
export type {
  BetaMasterSwitchSource,
  BetaMasterSwitchState,
  ExperimentalFeatureState,
  ExperimentalFlagMap,
  ExperimentalFlagSource,
} from '@xy-code/agent-core-v2/app/flag/flag';
export type {
  ExperimentalEffectTiming,
  ExperimentalProfile,
  ExperimentalStage,
  ExperimentalSurface,
  FlagDefinitionInput,
  FlagId,
  FlagSurface,
} from '@xy-code/agent-core-v2/app/flag/flagRegistry';

export type FlagDefinition = FlagDefinitionInput & { readonly id: FlagId };
