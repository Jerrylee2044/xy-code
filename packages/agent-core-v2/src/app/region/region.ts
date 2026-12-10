import type { XYCodeRegion, XYCodeRegionResolution } from '@xy-code/xy-code-oauth';

import { createDecorator, type ServiceIdentifier } from '#/_base/di/instantiation';

export interface IRegionService {
  readonly _serviceBrand: undefined;

  current(): XYCodeRegionResolution;
  getRegionAsync(): Promise<XYCodeRegion>;
}

export const IRegionService: ServiceIdentifier<IRegionService> =
  createDecorator<IRegionService>('regionService');
