import type { MathMethodDefinition, MethodId, PillarId } from '../types/math';
import { ADDITION_METHODS } from './addition';
import { ADVANCED_METHODS } from './advanced';
import { ALGEBRA_METHODS } from './algebra';
import { APPLIED_METHODS } from './applied';
import { CALCULUS_METHODS } from './calculus';
import { DIVISION_METHODS } from './division';
import { MULTIPLICATION_METHODS } from './multiplication';
import { PERCENTAGE_METHODS } from './percentages';
import { getPillarById, PILLARS } from './pillars';
import { PROBABILITY_METHODS } from './probability';
import { SUBTRACTION_METHODS } from './subtraction';

export { PILLARS, getPillarById };
export {
  ADDITION_METHODS,
  SUBTRACTION_METHODS,
  MULTIPLICATION_METHODS,
  DIVISION_METHODS,
  PERCENTAGE_METHODS,
  ADVANCED_METHODS,
  ALGEBRA_METHODS,
  APPLIED_METHODS,
  PROBABILITY_METHODS,
  CALCULUS_METHODS,
};

export const METHODS: MathMethodDefinition[] = [
  ...ADDITION_METHODS,
  ...SUBTRACTION_METHODS,
  ...MULTIPLICATION_METHODS,
  ...DIVISION_METHODS,
  ...PERCENTAGE_METHODS,
  ...ADVANCED_METHODS,
  ...ALGEBRA_METHODS,
  ...APPLIED_METHODS,
  ...PROBABILITY_METHODS,
  ...CALCULUS_METHODS,
];

export function getMethodById(id: MethodId): MathMethodDefinition {
  const found = METHODS.find((method) => method.id === id);
  if (!found) {
    throw new Error(`Método matemático no encontrado: ${id}`);
  }
  return found;
}

export function getMethodsByPillar(pillar: PillarId): MathMethodDefinition[] {
  return METHODS.filter((method) => method.pillar === pillar);
}

export {
  generateInfiniteProblem,
  generateRandomInputsForMethod,
  eloToDifficulty,
  computeEloDelta,
} from './proceduralGenerator';

export {
  diagnoseError,
  buildStepCheckpoints,
  getMethodTipsAndFormula,
} from './errorDiagnosis';

export {
  generateFlashMentalRound,
  generateEstimationRound,
  generateStrategyMatchBoard,
  generateCompareDuelRound,
} from './gamesEngine';

export {
  detectBestStrategy,
  generateStrategyChallenge,
  getDailyChallenge,
} from './strategyDetector';

export {
  EVERYDAY_CATEGORIES,
  calcSequentialDiscount,
  calcUnitPrice,
  calcTipSplit,
  calcVatForward,
  calcVatInverse,
  calcRuleOf72,
  calcCompoundGrowth,
  calcTripMetrics,
  calcRecipeScale,
  generateEverydayChallenges,
} from './everyday';

export type {
  EverydayCategoryId,
  EverydayCategoryInfo,
  EverydayChallenge,
} from './everyday';
