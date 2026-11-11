export interface CategoryMetadata {
  id: string;
  name: string;
  slug: string;
  targetFaceType?: string;
  isExhibition?: boolean;
  isOfficial?: boolean;
  maxRambahan?: number;
  arrowsPerRambahan?: number;
}

export interface ArrowValidationResult {
  expectedTotalArrows: number;
  recordedArrowsCount: number;
  missingArrowsCount: number;
  excessArrowsCount: number;
  isValid: boolean;
  message: string;
}
