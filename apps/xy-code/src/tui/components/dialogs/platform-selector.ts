import { OPEN_PLATFORMS } from '@moonshot-ai/xy-code-oauth';

import { XY_CODE_GLOBAL_PLATFORM_VALUE } from '#/utils/region';

import { ChoicePickerComponent, type ChoiceOption } from './choice-picker';

const XY_CODE_MAINLAND_CN_OPTION: ChoiceOption = {
  value: 'xy-code',
  label: 'XY Code (kimi.com/code)',
};
const XY_CODE_GLOBAL_OPTION: ChoiceOption = {
  value: XY_CODE_GLOBAL_PLATFORM_VALUE,
  label: 'XY Code (kimi.ai/code)',
};

function platformOptions(): readonly ChoiceOption[] {
  return [
    XY_CODE_MAINLAND_CN_OPTION,
    XY_CODE_GLOBAL_OPTION,
    ...OPEN_PLATFORMS.map((platform) => ({ value: platform.id, label: platform.name })),
  ];
}

export interface PlatformSelectorOptions {
  readonly onSelect: (platformId: string) => void;
  readonly onCancel: () => void;
}

export class PlatformSelectorComponent extends ChoicePickerComponent {
  constructor(opts: PlatformSelectorOptions) {
    super({
      title: 'Select a platform',
      options: [...platformOptions()],
      onSelect: opts.onSelect,
      onCancel: opts.onCancel,
    });
  }
}
