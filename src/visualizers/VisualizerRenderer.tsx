import React from 'react';
import type { VisualPayload } from '../types/math';
import { PlaceValueMergeViz } from './PlaceValueMergeViz';
import { CompensationMagnetViz } from './CompensationMagnetViz';
import { ChainPairsViz } from './ChainPairsViz';
import { NumberLineJumpViz } from './NumberLineJumpViz';
import { VedicComplementViz } from './VedicComplementViz';
import { AreaModelViz } from './AreaModelViz';
import { JapaneseLinesViz } from './JapaneseLinesViz';
import { HalvingDoublingViz } from './HalvingDoublingViz';
import { CrosswiseVedicViz } from './CrosswiseVedicViz';
import { DiffSquaresViz } from './DiffSquaresViz';
import { NearBaseCrossViz } from './NearBaseCrossViz';
import { TrachtenbergNeighborViz } from './TrachtenbergNeighborViz';
import { ChunkingDivisionViz } from './ChunkingDivisionViz';
import { RatioScaleViz } from './RatioScaleViz';
import { ModWheelViz } from './ModWheelViz';
import { FractionButterflyViz } from './FractionButterflyViz';
import { PercentageGridViz } from './PercentageGridViz';
import { CompoundBarViz } from './CompoundBarViz';
import { SquareRootGeoViz } from './SquareRootGeoViz';
import { CubeRootGeoViz } from './CubeRootGeoViz';
import { EquationBalanceViz } from './EquationBalanceViz';
import { GaussStaircaseViz } from './GaussStaircaseViz';
import { DoomsdayWheelViz } from './DoomsdayWheelViz';
import { FermiScaleViz } from './FermiScaleViz';
import { BayesGridViz } from './BayesGridViz';
import { CombinatoricsPascalViz } from './CombinatoricsPascalViz';
import { ExpectedValueViz } from './ExpectedValueViz';
import { NormalCurveViz } from './NormalCurveViz';
import { DerivativeSlopeViz } from './DerivativeSlopeViz';
import { IntegralRiemannViz } from './IntegralRiemannViz';
import { PythagorasVectorViz } from './PythagorasVectorViz';
import { QuadraticSquareViz } from './QuadraticSquareViz';
import { MatrixTransformViz } from './MatrixTransformViz';
import { UnitCircleTrigViz } from './UnitCircleTrigViz';

export interface VisualizerProps {
  visual: VisualPayload;
  activeStep: number;
  totalSteps: number;
  problemText?: string;
}

export const VisualizerRenderer: React.FC<VisualizerProps> = ({
  visual,
  activeStep,
  totalSteps,
  problemText,
}) => {
  switch (visual.kind) {
    case 'place-value-merge':
      return (
        <PlaceValueMergeViz
          data={visual}
          activeStep={activeStep}
          totalSteps={totalSteps}
          problemText={problemText}
        />
      );
    case 'compensation-magnet':
      return (
        <CompensationMagnetViz
          data={visual}
          activeStep={activeStep}
          totalSteps={totalSteps}
          problemText={problemText}
        />
      );
    case 'chain-pairs':
      return (
        <ChainPairsViz
          data={visual}
          activeStep={activeStep}
          totalSteps={totalSteps}
          problemText={problemText}
        />
      );
    case 'number-line-jump':
      return (
        <NumberLineJumpViz
          data={visual}
          activeStep={activeStep}
          totalSteps={totalSteps}
          problemText={problemText}
        />
      );
    case 'vedic-complement':
      return (
        <VedicComplementViz
          data={visual}
          activeStep={activeStep}
          totalSteps={totalSteps}
          problemText={problemText}
        />
      );
    case 'area-model':
      return (
        <AreaModelViz
          data={visual}
          activeStep={activeStep}
          totalSteps={totalSteps}
          problemText={problemText}
        />
      );
    case 'japanese-lines':
      return (
        <JapaneseLinesViz
          data={visual}
          activeStep={activeStep}
          totalSteps={totalSteps}
          problemText={problemText}
        />
      );
    case 'halving-doubling':
      return (
        <HalvingDoublingViz
          data={visual}
          activeStep={activeStep}
          totalSteps={totalSteps}
          problemText={problemText}
        />
      );
    case 'crosswise-vedic':
      return (
        <CrosswiseVedicViz
          data={visual}
          activeStep={activeStep}
          totalSteps={totalSteps}
          problemText={problemText}
        />
      );
    case 'diff-squares':
      return (
        <DiffSquaresViz
          data={visual}
          activeStep={activeStep}
          totalSteps={totalSteps}
          problemText={problemText}
        />
      );
    case 'near-base-cross':
      return (
        <NearBaseCrossViz
          data={visual}
          activeStep={activeStep}
          totalSteps={totalSteps}
          problemText={problemText}
        />
      );
    case 'trachtenberg-neighbor':
      return (
        <TrachtenbergNeighborViz
          data={visual}
          activeStep={activeStep}
          totalSteps={totalSteps}
          problemText={problemText}
        />
      );
    case 'chunking-division':
      return (
        <ChunkingDivisionViz
          data={visual}
          activeStep={activeStep}
          totalSteps={totalSteps}
          problemText={problemText}
        />
      );
    case 'ratio-scale':
      return (
        <RatioScaleViz
          data={visual}
          activeStep={activeStep}
          totalSteps={totalSteps}
          problemText={problemText}
        />
      );
    case 'mod-wheel':
      return (
        <ModWheelViz
          data={visual}
          activeStep={activeStep}
          totalSteps={totalSteps}
          problemText={problemText}
        />
      );
    case 'fraction-butterfly':
      return (
        <FractionButterflyViz
          data={visual}
          activeStep={activeStep}
          totalSteps={totalSteps}
          problemText={problemText}
        />
      );
    case 'percentage-grid':
      return (
        <PercentageGridViz
          data={visual}
          activeStep={activeStep}
          totalSteps={totalSteps}
          problemText={problemText}
        />
      );
    case 'compound-bar':
      return (
        <CompoundBarViz
          data={visual}
          activeStep={activeStep}
          totalSteps={totalSteps}
          problemText={problemText}
        />
      );
    case 'square-root-geo':
      return (
        <SquareRootGeoViz
          data={visual}
          activeStep={activeStep}
          totalSteps={totalSteps}
          problemText={problemText}
        />
      );
    case 'cube-root-geo':
      return (
        <CubeRootGeoViz
          data={visual}
          activeStep={activeStep}
          totalSteps={totalSteps}
          problemText={problemText}
        />
      );
    case 'equation-balance':
      return (
        <EquationBalanceViz
          data={visual}
          activeStep={activeStep}
          totalSteps={totalSteps}
          problemText={problemText}
        />
      );
    case 'gauss-staircase':
      return (
        <GaussStaircaseViz
          data={visual}
          activeStep={activeStep}
          totalSteps={totalSteps}
          problemText={problemText}
        />
      );
    case 'doomsday-wheel':
      return (
        <DoomsdayWheelViz
          data={visual}
          activeStep={activeStep}
          totalSteps={totalSteps}
          problemText={problemText}
        />
      );
    case 'fermi-scale':
      return (
        <FermiScaleViz
          data={visual}
          activeStep={activeStep}
          totalSteps={totalSteps}
          problemText={problemText}
        />
      );
    case 'bayes-grid':
      return (
        <BayesGridViz
          data={visual}
          activeStep={activeStep}
          totalSteps={totalSteps}
          problemText={problemText}
        />
      );
    case 'combinatorics-pascal':
      return (
        <CombinatoricsPascalViz
          data={visual}
          activeStep={activeStep}
          totalSteps={totalSteps}
          problemText={problemText}
        />
      );
    case 'expected-value':
      return (
        <ExpectedValueViz
          data={visual}
          activeStep={activeStep}
          totalSteps={totalSteps}
          problemText={problemText}
        />
      );
    case 'normal-curve':
      return (
        <NormalCurveViz
          data={visual}
          activeStep={activeStep}
          totalSteps={totalSteps}
          problemText={problemText}
        />
      );
    case 'derivative-slope':
      return (
        <DerivativeSlopeViz
          data={visual}
          activeStep={activeStep}
          totalSteps={totalSteps}
          problemText={problemText}
        />
      );
    case 'integral-riemann':
      return (
        <IntegralRiemannViz
          data={visual}
          activeStep={activeStep}
          totalSteps={totalSteps}
          problemText={problemText}
        />
      );
    case 'pythagoras-vector':
      return (
        <PythagorasVectorViz
          data={visual}
          activeStep={activeStep}
          totalSteps={totalSteps}
          problemText={problemText}
        />
      );
    case 'quadratic-square':
      return (
        <QuadraticSquareViz
          data={visual}
          activeStep={activeStep}
          totalSteps={totalSteps}
          problemText={problemText}
        />
      );
    case 'matrix-transform':
      return (
        <MatrixTransformViz
          data={visual}
          activeStep={activeStep}
          totalSteps={totalSteps}
          problemText={problemText}
        />
      );
    case 'unit-circle-trig':
      return (
        <UnitCircleTrigViz
          data={visual}
          activeStep={activeStep}
          totalSteps={totalSteps}
          problemText={problemText}
        />
      );
    default: {
      const _exhaustive: never = visual;
      return _exhaustive;
    }
  }
};
